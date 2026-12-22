"""Owner-authorized, scheduled public GitHub -> Firestore synchronization."""
import base64
import json
import os
import re
import sys
from pathlib import Path
from urllib.parse import quote, urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError

OWNER = "kassiyaderoman-create"
FOLDERS = ("screenshots", "docs/screenshots")
LABEL = "[GitHub] "
ROOT = Path(__file__).resolve().parents[1]
MAX_REPOS = 500
IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp", ".gif"}

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def github(path, missing_ok=False):
    headers = {"Accept":"application/vnd.github+json", "User-Agent":"LIMA-OS-Sync"}
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = "Bearer " + token
    try:
        with build_opener(NoRedirect()).open(Request("https://api.github.com" + path, headers=headers), timeout=30) as r:
            return json.loads(r.read(8_000_000))
    except HTTPError as e:
        if e.code == 404 and missing_ok:
            return None
        raise RuntimeError(f"GitHub API HTTP {e.code}") from None

def eligible(repo):
    return (repo.get("owner",{}).get("login","").lower() == OWNER.lower()
        and repo.get("private") is False and repo.get("visibility","public") == "public"
        and isinstance(repo.get("id"), int) and isinstance(repo.get("name"), str) and bool(repo.get("name"))
        and repo.get("html_url","").rstrip("/").lower() == f"https://github.com/{OWNER}/{repo.get('name','')}".lower())

def list_repos():
    repos = []
    for page in range(1, 6):
        chunk = github(f"/users/{OWNER}/repos?type=owner&per_page=100&page={page}&sort=updated")
        if not isinstance(chunk, list):
            raise RuntimeError("Unexpected repository response")
        repos.extend(r for r in chunk if eligible(r))
        if len(chunk) < 100:
            break
    return repos[:MAX_REPOS]

def safe_http(value):
    if not isinstance(value, str) or not value.strip():
        return ""
    value = value.strip()
    if not re.match(r"^https?://", value, re.I):
        if "://" in value or any(c.isspace() for c in value) or ":" in value:
            return ""
        value = "https://" + value
    try:
        u = urlsplit(value)
        if u.scheme in ("http","https") and u.hostname and not u.username and not u.password and not any(c.isspace() for c in value):
            return value[:500]
    except ValueError:
        pass
    return ""

def norm(value):
    return (value or "").strip().rstrip("/").lower()

def match_project(repo, projects):
    matches = [p for p in projects if p.get("githubRepoId") == repo["id"] or norm(p.get("repoUrl")) == norm(repo.get("html_url"))]
    if len(matches) == 1:
        return matches[0], False
    if matches:
        return None, True
    # Do not silently link a manual project with the same title.
    collision = any(p.get("id") == f'gh-{repo["id"]}' or norm(p.get("title")) == norm(repo["name"]) for p in projects)
    return None, collision

def repo_path(repo):
    return f"/repos/{OWNER}/{quote(repo['name'], safe='')}"

def readme_summary(repo):
    doc = github(repo_path(repo) + "/readme", missing_ok=True)
    if not isinstance(doc, dict) or doc.get("encoding") != "base64":
        return ""
    try:
        return base64.b64decode(doc.get("content","")).decode("utf-8", errors="replace").strip()[:1800]
    except (ValueError, TypeError):
        return ""

def get_screenshots(repo):
    found, items = False, []
    for folder in FOLDERS:
        result = github(repo_path(repo) + "/contents/" + quote(folder, safe="/"), missing_ok=True)
        if result is None:
            continue
        if not isinstance(result, list):
            continue
        found = True
        for item in sorted(result, key=lambda x: x.get("name","").lower()):
            name, path = item.get("name",""), item.get("path","")
            if item.get("type") != "file" or Path(name).suffix.lower() not in IMAGE_EXT:
                continue
            if not path.startswith(folder + "/") or "/" in name or not (0 < item.get("size",0) <= 10_000_000):
                continue
            url = "https://raw.githubusercontent.com/" + "/".join(quote(str(v), safe="") for v in (OWNER, repo["name"], repo.get("default_branch") or "main")) + "/" + quote(path, safe="/")
            # Cache-bust when the public image changes in GitHub.
            sha = item.get("sha","")
            if re.fullmatch(r"[a-fA-F0-9]{40,64}", sha):
                url += "?v=" + sha
            if len(url) <= 1000:
                items.append({"label": (LABEL + name)[:140], "url": url})
    return items[:12] if found else None

def merge_screenshots(existing, incoming):
    if incoming is None:
        return existing
    manual = [x for x in (existing or []) if not str(x.get("label","")).startswith(LABEL)]
    return (manual + incoming)[:12]

def make_draft(repo, images, summary, order, mode):
    tags = list(dict.fromkeys(x for x in [repo.get("language"), *(repo.get("topics") or [])] if isinstance(x,str) and x))[:20]
    cover = ""
    return {"id":f'gh-{repo["id"]}', "title":str(repo["name"])[:140], "category":"GitHub Repository",
        "status":"Archived" if repo.get("archived") else "Active", "visibility":"published" if mode == "automatic" else "draft",
        "featured":False, "order":order, "year":str(repo.get("created_at") or "")[:4],
        "summary":str(repo.get("description") or summary or "")[:2000], "notes":"", "tags":tags,
        "liveUrl":safe_http(repo.get("homepage")), "repoUrl":safe_http(repo.get("html_url")),
        "coverUrl":cover, "screenshots":images or [], "versionHistory":[], "downloads":[],
        "githubRepoId":repo["id"], "githubLanguage":repo.get("language"), "githubStars":int(repo.get("stargazers_count") or 0),
        "source":"github", "deleted":False, "deletedAt":None}

def changes_for_existing(repo, project, images):
    if project.get("deleted"):
        return {}
    fields = {"githubRepoId":repo["id"], "githubLanguage":repo.get("language"),
        "githubStars":int(repo.get("stargazers_count") or 0)}
    if not project.get("repoUrl"):
        fields["repoUrl"] = safe_http(repo.get("html_url"))
    if not project.get("liveUrl") and safe_http(repo.get("homepage")):
        fields["liveUrl"] = safe_http(repo.get("homepage"))
    if images is not None:
        fields["screenshots"] = merge_screenshots(project.get("screenshots",[]), images)
    return {k:v for k,v in fields.items() if project.get(k) != v}

def main():
    mode = os.environ.get("GITHUB_SYNC_MODE") or "approval"
    if mode not in ("approval","automatic","manual"):
        raise RuntimeError("Invalid GITHUB_SYNC_MODE")
    if mode == "manual" and os.environ.get("GITHUB_EVENT_NAME") == "schedule":
        print("Manual mode: scheduled sync skipped.")
        return
    if os.environ.get("GITHUB_REPOSITORY_OWNER", OWNER).lower() != OWNER.lower():
        raise RuntimeError("Repository owner does not match configured owner")
    dry = os.environ.get("SYNC_DRY_RUN","true").lower() != "false"
    config = json.loads((ROOT / "firebase-applet-config.json").read_text())
    # No credentials are stored in the repository or emitted in logs.
    raw = os.environ.get("FIREBASE_SYNC_CREDENTIALS")
    if not raw:
        raise RuntimeError("FIREBASE_SYNC_CREDENTIALS Actions secret is missing")
    from google.cloud import firestore
    from google.oauth2 import service_account
    account = json.loads(raw)
    if account.get("project_id") != config["projectId"]:
        raise RuntimeError("Credential project does not match LIMA OS")
    creds = service_account.Credentials.from_service_account_info(account)
    db = firestore.Client(project=config["projectId"], database=config.get("firestoreDatabaseId") or "(default)", credentials=creds)
    docs = list(db.collection("projects").stream())
    projects = [{**s.to_dict(), "_document_id":s.id} for s in docs]
    order = max([p.get("order",0) for p in projects if isinstance(p.get("order"),(int,float))] or [-1]) + 1
    excluded = set(json.loads((ROOT/"scripts/github-sync-exclude.json").read_text()))
    fetched = imported = updated = skipped = 0
    repos = list_repos()
    fetched = len(repos)
    errors = 0
    for repo in repos:
        if repo["id"] in excluded or repo["name"] in excluded:
            skipped += 1
            continue
        existing, collision = match_project(repo, projects)
        if collision or (existing and existing.get("deleted")) or (not existing and (repo.get("fork") or repo.get("archived"))):
            skipped += 1
            continue
        try:
            images = get_screenshots(repo)
            if existing:
                ref = db.collection("projects").document(existing["_document_id"])
                @firestore.transactional
                def update_in_transaction(transaction):
                    snap = ref.get(transaction=transaction)
                    if not snap.exists:
                        return False
                    fresh = snap.to_dict()
                    # Never overwrite concurrent admin edits or restore deleted content.
                    if fresh.get("deleted") or (fresh.get("githubRepoId") != repo["id"] and norm(fresh.get("repoUrl")) != norm(repo.get("html_url"))):
                        return False
                    patch = changes_for_existing(repo, fresh, images)
                    if patch and not dry:
                        transaction.update(ref, {**patch, "updatedAt":firestore.SERVER_TIMESTAMP})
                    return bool(patch)
                if update_in_transaction(db.transaction()):
                    updated += 1
                else:
                    skipped += 1
            else:
                summary = "" if repo.get("description") else readme_summary(repo)
                draft = make_draft(repo, images, summary, order, mode)
                ref = db.collection("projects").document(draft["id"])
                if not dry:
                    ref.create({**draft, "createdBy":"github-auto-sync", "createdAt":firestore.SERVER_TIMESTAMP, "updatedAt":firestore.SERVER_TIMESTAMP})
                projects.append({**draft, "_document_id":draft["id"]})
                order += 1
                imported += 1
        except Exception as exc:
            # Never log credentials, request details, or private documents.
            errors += 1
            print(f"Skipped repository ID {repo['id']}: {type(exc).__name__}", file=sys.stderr)
    message = f"{'DRY RUN — ' if dry else ''}Auto Sync ({mode}): {imported} new, {updated} updated, {skipped} skipped, {errors} errors."
    print(message)
    if not dry:
        ref = db.collection("github_sync_logs").document()
        ref.set({"id":ref.id,"username":OWNER,"fetchedCount":fetched,"importedCount":imported,
            "updatedCount":updated,"skippedCount":skipped,"status":"error" if errors else "ok",
            "message":message,"actorUid":"github-auto-sync","createdAt":firestore.SERVER_TIMESTAMP})
        if imported and mode != "automatic":
            ref = db.collection("notifications").document()
            ref.set({"id":ref.id,"title":"GitHub Auto Sync","message":f"{imported} new draft project(s) ready for review.",
                "kind":"admin","audience":"admin","createdBy":"github-auto-sync","createdAt":firestore.SERVER_TIMESTAMP})
    if errors:
        raise RuntimeError("One or more repositories failed; see sync history.")

if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(f"Sync stopped: {type(e).__name__}", file=sys.stderr)
        sys.exit(1)
