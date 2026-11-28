"""Reconcile public GitHub metadata into ONE machine-owned Notion block.
No third-party dependencies. Never exports Notion content to public logs/files.
"""
import datetime
import json
import os
import re
import sys
import urllib.request
import urllib.error


def request(url, token, method='GET', body=None, notion=False):
    headers = {'Accept': 'application/json',
               'Content-Type': 'application/json', 'User-Agent': 'dm-progress-sync'}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    if notion:
        headers['Notion-Version'] = '2025-09-03'
    req = urllib.request.Request(url, headers=headers, method=method,
                                 data=None if body is None else json.dumps(body).encode())
    # No automatic retries of writes; reconciliation safely replaces the same block.
    try:
        with urllib.request.urlopen(req, timeout=25) as response:
            return json.load(response)
    except urllib.error.HTTPError as exc:
        # Identify the failing service/operation, never log bodies or headers.
        if notion:
            hint = ('Open the Agent Guide page → Connections and add DM GitHub Progress; '
                    'confirm it can read/update that page and the target block still exists.')
            operation = 'Notion status block ' + method
        else:
            operation = 'GitHub ' + url.split('/portfolio/', 1)[-1].split('?', 1)[0]
            hint = 'Check workflow token permissions and resource availability.'
        raise ValueError(f'SYNC PENDING: {operation}: HTTP {exc.code}. {hint}') from None


def render(repo, head, prs, runs, pages, stamp):
    lines = [f'AUTOMATIC GITHUB STATUS | checked {stamp}',
             f'Repository: https://github.com/{repo}',
             f'Main: https://github.com/{repo}/commit/{head["sha"]}',
             'Recent PRs (latest 10 by update; not a complete backlog):']
    for pr in prs[:10]:
        state = 'merged' if pr.get('merged_at') else pr['state']
        lines.append(f'#{pr["number"]}: {state} | {pr["html_url"]}')
    lines.append('Recent workflow runs (latest 5; not proof of customer delivery):')
    for run in runs[:5]:
        lines.append(f'{run["head_sha"][:7]}: {run.get("conclusion") or run["status"]} | {run["html_url"]}')
    lines.append(f'GitHub Pages build status: {pages.get("status", "unknown")}. '
                 'Build status is not independent live-site verification.')
    lines.append('Business completion, cash received, enquiry delivery and Studio/Ops migration '
                 'are NOT inferred from commits, merges or green checks. '
                 'Private goals/queue remain in Notion; agents must read them before work. '
                 'Detailed PR/check evidence covers portfolio; the allowlisted inventory below covers public activity only. Older timestamps mean stale evidence.')
    return '\n'.join(lines)


# Explicit public metadata allowlist. No private repository credentials or source files.
PUBLIC_REPOS = ('dm-ops', 'ally-repair', 'gym', 'hwj-valets', 'kcmcleaning',
                'lwp-painting', 'dannysvault.github.io', 'previews', 'dropshipping')

def portfolio_inventory():
    lines = ['Other operations — public repository activity only (not business completion):']
    for name in PUBLIC_REPOS:
        repo = 'dmwebserv/' + name
        try:
            # Anonymous public API: a future private repo must become unknown, not leak metadata.
            data = request('https://api.github.com/repos/' + repo, '')
            if data.get('private') is not False:
                raise ValueError('Not public')
            stamp = data.get('pushed_at')
            if not isinstance(stamp, str) or not re.fullmatch(r'[0-9T:Z+.-]{10,40}', stamp):
                stamp = 'unknown'
            lines.append(f'https://github.com/{repo} | last push {stamp}' + (' | archived' if data.get('archived') else ''))
        except Exception:
            lines.append(f'https://github.com/{repo} | unavailable/private/rate-limited — not checked')
    lines.append('No source, backups, personal logs, correspondence or private Notion content copied. '
                 'Repository activity does not prove customer delivery, payments or readiness.')
    return '\n'.join(lines)


def rich_text(text):
    # ASCII GitHub metadata means each character is one UTF-16 code unit.
    return [{'type': 'text', 'text': {'content': text[i:i+1800]}}
            for i in range(0, len(text), 1800)]


def main():
    repo = os.environ.get('GITHUB_REPOSITORY', '')
    token = os.environ.get('GH_TOKEN', '')
    notion_token = os.environ.get('NOTION_SYNC_TOKEN', '')
    block = os.environ.get('NOTION_PROGRESS_BLOCK_ID', '')
    if not token or not notion_token or not re.fullmatch(r'[\da-fA-F-]{32,36}', block):
        raise ValueError('SYNC PENDING: configure NOTION_SYNC_TOKEN and NOTION_PROGRESS_BLOCK_ID; see docs/automatic-progress.md')
    if repo != 'dmwebserv/portfolio':
        raise ValueError('Repository not authorised for this snapshot')
    base = 'https://api.github.com/repos/' + repo
    head = request(base + '/commits/main', token)
    prs = request(base + '/pulls?state=all&sort=updated&direction=desc&per_page=10', token)
    runs = request(base + '/actions/runs?per_page=5', token)['workflow_runs']
    pages = request(base + '/pages', token)
    text = render(repo, head, prs, runs, pages, datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'))
    text += '\n\n' + portfolio_inventory()
    url = 'https://api.notion.com/v1/blocks/' + block
    existing = request(url, notion_token, notion=True)
    if existing.get('type') != 'paragraph' or existing.get('archived'):
        raise ValueError('Target must be the active machine-owned paragraph; no write made')
    old = ''.join(t.get('plain_text', t.get('text', {}).get('content', '')) for t in existing['paragraph']['rich_text'])
    if not old.startswith('AUTOMATIC GITHUB STATUS'):
        raise ValueError('Target is not the machine-owned status block; no write made')
    request(url, notion_token, 'PATCH', {'paragraph': {'rich_text': rich_text(text)}}, notion=True)
    saved = request(url, notion_token, notion=True)
    actual = ''.join(t.get('plain_text', t.get('text', {}).get('content', '')) for t in saved['paragraph']['rich_text'])
    if actual != text:
        raise ValueError('SYNC PENDING: readback did not match')
    print('PASS: progress snapshot updated and read back. No private Notion content exported.')


if __name__ == '__main__':
    try:
        main()
    except urllib.error.HTTPError as exc:
        print(f'SYNC PENDING: API HTTP {exc.code}; check integration access and Actions permissions.', file=sys.stderr)
        sys.exit(1)
    except Exception as exc:
        # Do not log remote response bodies, tokens or private page content.
        print('::error::' + (str(exc) if isinstance(exc, ValueError) else 'SYNC PENDING: request failed; retry workflow.'), file=sys.stderr)
        sys.exit(1)
