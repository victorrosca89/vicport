import pathlib
import subprocess
import unittest

ROOT = pathlib.Path(__file__).parent


class PublishedCallLinkTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        subprocess.run(["python", str(ROOT / "build.py")], check=True)

    def test_published_links_are_site_root_relative(self):
        source = (ROOT / "dist/assets/call-links.js").read_text("utf-8")
        script = source.replace("import.meta.url", '"https://victorrosca89.github.io/vicport/assets/call-links.js"')
        script += '''
const expected = "https://victorrosca89.github.io/vicport/apel/?code=ABC-DEF-234";
if (callUrl({code: "ABC-DEF-234"}) !== expected) throw Error(callUrl({code: "ABC-DEF-234"}));
if (callUrl({review: "r1"}) !== "https://victorrosca89.github.io/vicport/apel/?review=r1") throw Error("Review route");
if (inviteCode(expected) !== "ABC-DEF-234") throw Error("Full link input");
if (inviteCode("abc def 234") !== "ABC-DEF-234") throw Error("Code normalization");
for (const value of ["bad", "ABCDEFGHIJK", "https://example.test/no-code"]) {
  let rejected = false;
  try { inviteCode(value); } catch { rejected = true; }
  if (!rejected) throw Error("Accepted invalid input: " + value);
}
'''
        subprocess.run(["node", "--input-type=module", "-e", script], check=True)

    def test_local_links_work_before_build(self):
        source = (ROOT / "assets/call-links.js").read_text("utf-8")
        script = source.replace("import.meta.url", '"http://127.0.0.1:8123/assets/call-links.js"')
        script += '\nif (callUrl({code: "ABC-DEF-234"}) !== "http://127.0.0.1:8123/apel.html?code=ABC-DEF-234") throw Error("Local route");'
        subprocess.run(["node", "--input-type=module", "-e", script], check=True)

    def test_about_page_is_removed(self):
        self.assertFalse((ROOT / "despre.html").exists())
        self.assertFalse((ROOT / "dist" / "about").exists())
        self.assertFalse((ROOT / "dist" / "despre.html").exists())
        for page in (ROOT / "dist").rglob("*.html"):
            html = page.read_text("utf-8")
            self.assertNotIn("despre.html", html)
            self.assertNotIn("/vicport/about/", html)
        bundle = (ROOT / "dist/assets/portofoliu/index-Bc4bMYXp.js").read_text("utf-8")
        self.assertNotIn("/about/", bundle)

    def test_clean_route_and_old_redirect_keep_query(self):
        page = (ROOT / "dist/apel/index.html").read_text("utf-8")
        self.assertIn('<base href="../">', page)
        self.assertIn('assets/call.js?v=103', page)
        redirect = (ROOT / "dist/apel.html").read_text("utf-8")
        self.assertIn('location.search+location.hash', redirect)

    def test_nested_invite_404_recovers_query(self):
        page = (ROOT / "dist/404.html").read_text("utf-8")
        self.assertIn('location.replace("/vicport/apel/" + location.search + location.hash)', page)

    def test_login_redirect_is_same_origin_and_call_only(self):
        page = (ROOT / "dist/feed/index.html").read_text("utf-8")
        self.assertIn('target.origin === callPage.origin && target.pathname === callPage.pathname', page)

    def test_review_navigation_does_not_use_document_relative_paths(self):
        js = (ROOT / "dist/assets/call.js").read_text("utf-8")
        self.assertIn('location.assign(callUrl({ review: d.review }))', js)
        self.assertNotIn('location.href).href;', js)


if __name__ == "__main__":
    unittest.main()
