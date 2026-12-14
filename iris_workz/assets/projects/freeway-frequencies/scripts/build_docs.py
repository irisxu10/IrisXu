"""Render the project's research Markdown into one static HTML page
(research/method-and-sources.html) so it reads the same locally and on
GitHub Pages. Handles only the Markdown used in these docs: headings,
paragraphs, lists, tables, fenced code, blockquotes, **bold**, *italic*,
`code` and [links](url). Usage: python3 -I build_docs.py TITLE OUT.html A.md [B.md ...]
"""
import html, re, sys

def inline(s):
    s = html.escape(s, quote=False)
    s = re.sub(r'`([^`]+)`', r'<code>\1</code>', s)
    s = re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', s)
    s = re.sub(r'(?<![\w*])\*([^*\s][^*]*)\*(?!\w)', r'<em>\1</em>', s)
    def link(m):
        href = m.group(2)
        href = re.sub(r'^(RESEARCH|METHODOLOGY|SOURCES|DESIGN-SYSTEM)\.md#', '#', href)
        href = re.sub(r'^(RESEARCH|METHODOLOGY|SOURCES|DESIGN-SYSTEM)\.md$', '#' + m.group(2)[:-3].lower(), href)
        return '<a href="%s">%s</a>' % (html.escape(href), m.group(1))
    s = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', link, s)
    s = re.sub(r'(?<![">])(https?://[^\s<|)]+?)([.,;:]?)(?=[\s<|)]|$)', r'<a href="\1">\1</a>\2', s)
    return s

def slug(t):
    return re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')

def convert(md, docid):
    out, lines, i = [], md.split('\n'), 0
    out.append('<section id="%s">' % docid)
    while i < len(lines):
        ln = lines[i]
        if ln.startswith('```'):
            j = i + 1
            while j < len(lines) and not lines[j].startswith('```'): j += 1
            out.append('<pre><code>%s</code></pre>' % html.escape('\n'.join(lines[i+1:j])))
            i = j + 1; continue
        m = re.match(r'(#{1,3}) (.*)', ln)
        if m:
            lvl = len(m.group(1)) + 1
            out.append('<h%d id="%s">%s</h%d>' % (lvl, slug(m.group(2)), inline(m.group(2)), lvl)); i += 1; continue
        if ln.startswith('|'):
            rows = []
            while i < len(lines) and lines[i].startswith('|'):
                rows.append([c.strip() for c in lines[i].strip().strip('|').split('|')]); i += 1
            t = '<div class="tw"><table><thead><tr>' + ''.join('<th>%s</th>' % inline(c) for c in rows[0]) + '</tr></thead><tbody>'
            for r in rows[2:]: t += '<tr>' + ''.join('<td>%s</td>' % inline(c) for c in r) + '</tr>'
            out.append(t + '</tbody></table></div>'); continue
        if re.match(r'\s*(- |\d+\. )', ln):
            tag = 'ol' if re.match(r'\s*\d+\. ', ln) else 'ul'
            items = []
            while i < len(lines) and (re.match(r'\s*(- |\d+\. )', lines[i]) or (lines[i].startswith('   ') and lines[i].strip())):
                if re.match(r'\s*(- |\d+\. )', lines[i]):
                    items.append([re.sub(r'^\s*(- |\d+\. )', '', lines[i]), lines[i].startswith(' ')])
                else: items[-1][0] += ' ' + lines[i].strip()
                i += 1
            h = '<%s>' % tag; open_sub = False
            for text, sub in items:
                if sub and not open_sub: h = h[:-5] + '<ul>' if h.endswith('</li>') else h + '<ul>'; open_sub = True
                elif not sub and open_sub: h += '</ul></li>'; open_sub = False
                h += '<li>%s</li>' % inline(text)
            if open_sub: h += '</ul></li>'
            out.append(h + '</%s>' % tag); continue
        if ln.startswith('> '):
            out.append('<blockquote>%s</blockquote>' % inline(ln[2:])); i += 1; continue
        if ln.strip():
            para = [ln]; i += 1
            while i < len(lines) and lines[i].strip() and not re.match(r'(#|\||```|> |\s*- |\s*\d+\. )', lines[i]):
                para.append(lines[i]); i += 1
            out.append('<p>%s</p>' % inline(' '.join(para))); continue
        i += 1
    out.append('</section>')
    return '\n'.join(out)

CSS = '''body{margin:0;background:#F3EEE4;color:#1E1C18;font:17px/1.6 Georgia,"Times New Roman",serif}
main{max-width:860px;margin:0 auto;padding:48px 24px 96px;overflow-wrap:break-word}
.top{font:13px/1.4 ui-monospace,Menlo,monospace;letter-spacing:.04em;margin-bottom:40px}
h1{font-weight:400;font-size:40px;line-height:1.1;margin:0 0 8px}
h2{font-weight:400;font-size:30px;margin:64px 0 12px;padding-top:24px;border-top:1px solid #1E1C18}
h3{font-size:21px;font-weight:400;margin:36px 0 8px}
h4{font:600 14px/1.4 ui-monospace,Menlo,monospace;letter-spacing:.04em;text-transform:uppercase;margin:28px 0 8px}
a{color:inherit;text-underline-offset:3px}a:focus-visible{outline:2px solid #2446C7;outline-offset:2px}
code{font:14px ui-monospace,Menlo,monospace;background:rgba(30,28,24,.06);padding:1px 4px}
pre{overflow-x:auto;background:rgba(30,28,24,.06);padding:14px}pre code{background:none;padding:0}
.tw{overflow-x:auto;margin:16px 0}table{border-collapse:collapse;font-size:15px;line-height:1.45;min-width:100%}
th,td{text-align:left;vertical-align:top;border-bottom:1px solid rgba(30,28,24,.25);padding:8px 10px 8px 0}
th{font:600 12px/1.4 ui-monospace,Menlo,monospace;letter-spacing:.04em;text-transform:uppercase}
blockquote{margin:0 0 16px;font-style:italic;font-size:22px}'''

if __name__ == '__main__':
    title, out, docs = sys.argv[1], sys.argv[2], sys.argv[3:]
    body = '\n'.join(convert(open(d, encoding='utf-8').read(), re.sub(r'\.md$', '', d.split('/')[-1]).lower()) for d in docs)
    page = ('<!DOCTYPE html>\n<html lang="en">\n<head>\n<script src="../../../../site-lock.js"></script>\n<meta charset="UTF-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1.0">\n<title>%s — Method and sources</title>\n<style>%s</style>\n</head>\n<body>\n<main>\n'
            '<p class="top"><a href="../../../../other-work/%s.html">&larr; %s</a> &nbsp;·&nbsp; <a href="../interactive/index.html">Open the interactive</a></p>\n'
            '<h1>%s: method, sources and research</h1>\n%s\n<p class="top" style="margin-top:64px">Generated from the Markdown files in this folder by scripts/build_docs.py.</p>\n</main>\n</body>\n</html>\n') % (
        html.escape(title), CSS, sys.argv[1].lower().replace(' ', '-'), html.escape(title), html.escape(title), body)
    open(out, 'w', encoding='utf-8').write(page)
    print('wrote', out)
