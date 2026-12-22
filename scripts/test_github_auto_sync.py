import unittest
from unittest.mock import patch
from github_auto_sync import *

REPO = {"id":5,"name":"NewProject","html_url":f"https://github.com/{OWNER}/NewProject",
 "owner":{"login":OWNER},"private":False,"visibility":"public","description":"Example",
 "language":"TypeScript","topics":["web"],"stargazers_count":3,"homepage":"example.com",
 "default_branch":"main","created_at":"2026-01-01","archived":False,"fork":False}

class SyncTests(unittest.TestCase):
    def test_public_owner(self):
        self.assertTrue(eligible(REPO))
        self.assertFalse(eligible({**REPO,"private":True}))
        self.assertFalse(eligible({**REPO,"owner":{"login":"other"}}))
    def test_new_mode(self):
        self.assertEqual(make_draft(REPO,[],"",1,"approval")["visibility"], "draft")
        self.assertEqual(make_draft(REPO,[],"",1,"automatic")["visibility"],"published")
    def test_duplicate_and_collision(self):
        p={"id":"old","githubRepoId":5}
        self.assertEqual(match_project(REPO,[p]),(p,False))
        self.assertEqual(match_project(REPO,[{"title":"NewProject"}]),(None,True))
    def test_preserve_manual_content(self):
        p={"title":"Manual title","summary":"Custom","coverUrl":"custom","visibility":"private","screenshots":[{"label":"Manual","url":"a"},{"label":"[GitHub] old","url":"b"}]}
        patch_data=changes_for_existing(REPO,p,[{"label":"[GitHub] new","url":"c"}])
        self.assertEqual(patch_data["screenshots"],[{"label":"Manual","url":"a"},{"label":"[GitHub] new","url":"c"}])
        for k in ("title","summary","coverUrl","visibility"):
            self.assertNotIn(k,patch_data)
    def test_deleted_untouched(self):
        self.assertEqual(changes_for_existing(REPO,{"deleted":True},[]),{})
    def test_no_folder_does_not_remove_images(self):
        p=[{"label":"[GitHub] old","url":"a"}]
        self.assertEqual(merge_screenshots(p,None),p)
    def test_screenshot_allowlist(self):
        with patch("github_auto_sync.github",side_effect=[[{"name":"cover.jpg","path":"screenshots/cover.jpg","type":"file","size":100,"sha":"a"*40},{"name":"x.svg","path":"screenshots/x.svg","type":"file","size":100}],None]):
            images=get_screenshots(REPO)
        self.assertEqual(len(images),1)
        self.assertTrue(images[0]["url"].endswith("?v="+"a"*40))
    def test_bad_urls(self):
        self.assertEqual(safe_http("javascript:alert(1)"),"")
        self.assertEqual(safe_http("https://a:b@example.com"),"")
        self.assertEqual(safe_http("example.com"),"https://example.com")

if __name__=="__main__":
    unittest.main()
