"""Builds book/index.html (the booking page "Get started" opens) from tools/book_source.html,
adding the RW logo symbols from tools/homepage_source.html. Run: python3 tools/build_book.py"""
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
hp = (root / 'tools' / 'homepage_source.html').read_text()
logos = '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + ''.join(
    re.search(r'<symbol id="%s".*?</symbol>' % k, hp, re.S).group(0) for k in ('rw-dark', 'rw-light')) + '</svg>'
src = (root / 'tools' / 'book_source.html').read_text()
assert '<!--RW_LOGOS-->' in src
out = root / 'book' / 'index.html'
out.parent.mkdir(exist_ok=True)
out.write_text(src.replace('<!--RW_LOGOS-->', logos))
print('built book/index.html', len(out.read_text()) // 1024, 'KB')
