"""Offline contract tests; no live requests or credentials."""
import importlib.util
import os
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('sync', 'scripts/sync-notion-progress.py')
sync = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sync)


class ProgressTests(unittest.TestCase):
    @patch('urllib.request.urlopen')
    def test_safe_notion_diagnostic(self, urlopen):
        import urllib.error
        urlopen.side_effect = urllib.error.HTTPError('https://api.notion.com/v1/blocks/test', 404, 'missing', {}, None)
        with self.assertRaisesRegex(ValueError, 'Notion status block GET: HTTP 404'):
            sync.request('https://api.notion.com/v1/blocks/test', 'secret', notion=True)

    @patch('urllib.request.urlopen')
    def test_safe_github_diagnostic(self, urlopen):
        import urllib.error
        url = 'https://api.github.com/repos/dmwebserv/portfolio/pages'
        urlopen.side_effect = urllib.error.HTTPError(url, 404, 'missing', {}, None)
        with self.assertRaisesRegex(ValueError, 'GitHub pages: HTTP 404'):
            sync.request(url, 'secret')

    @patch.object(sync, 'request')
    def test_public_inventory_never_uses_token_or_private_data(self, request):
        request.side_effect = lambda url, token: {'private': False, 'pushed_at': '2026-11-12T12:00:00Z', 'secret': 'NOT EXPORTED'}
        text = sync.portfolio_inventory()
        self.assertIn('dmwebserv/dm-ops', text)
        self.assertNotIn('NOT EXPORTED', text)
        self.assertTrue(all(call.args[1] == '' for call in request.call_args_list))

    @patch.object(sync, 'request', side_effect=ValueError('private provider body'))
    def test_inventory_failures_are_explicit_unknown(self, request):
        text = sync.portfolio_inventory()
        self.assertEqual(text.count('not checked'), len(sync.PUBLIC_REPOS))
        self.assertNotIn('private provider body', text)

    def test_render_truth_and_bounds(self):
        prs = [{'number': i, 'state': 'closed', 'merged_at': 'yes' if i == 0 else None,
                'html_url': f'https://github.com/dmwebserv/portfolio/pull/{i}'} for i in range(12)]
        text = sync.render('dmwebserv/portfolio', {'sha': 'abc'}, prs, [], {'status': 'built'}, 'now')
        self.assertIn('#0: merged', text)
        self.assertIn('#1: closed', text)
        self.assertNotIn('#10:', text)
        self.assertIn('NOT inferred', text)
        self.assertIn('not independent live-site verification', text)
        self.assertEqual(''.join(t['text']['content'] for t in sync.rich_text(text)), text)
        self.assertTrue(all(len(t['text']['content']) <= 1800 for t in sync.rich_text(text)))

    @patch.dict(os.environ, {'GH_TOKEN': '', 'NOTION_SYNC_TOKEN': ''}, clear=True)
    @patch.object(sync, 'request')
    def test_missing_credentials_never_requests(self, request):
        with self.assertRaisesRegex(ValueError, 'SYNC PENDING'):
            sync.main()
        request.assert_not_called()

    def execute(self, target='AUTOMATIC GITHUB STATUS pending', corrupt=False):
        writes = []
        def fake(url, token, method='GET', body=None, notion=False):
            if '/commits/main' in url: return {'sha': 'abc'}
            if '/pulls?' in url: return []
            if '/actions/runs?' in url: return {'workflow_runs': []}
            if url.endswith('/pages'): return {'status': 'built'}
            if method == 'PATCH':
                writes.append(body)
                return {}
            content = body
            if writes:
                content = 'wrong' if corrupt else ''.join(t['text']['content'] for t in writes[0]['paragraph']['rich_text'])
            else: content = target
            return {'type': 'paragraph', 'paragraph': {'rich_text': [{'plain_text': content}]}}
        env = {'GITHUB_REPOSITORY': 'dmwebserv/portfolio', 'GH_TOKEN': 'fake',
               'NOTION_SYNC_TOKEN': 'fake', 'NOTION_PROGRESS_BLOCK_ID': 'a' * 32}
        with patch.dict(os.environ, env, clear=True), patch.object(sync, 'request', side_effect=fake):
            sync.main()
        return writes

    def test_replaces_one_block(self):
        self.assertEqual(len(self.execute()), 1)

    def test_refuses_human_content(self):
        with self.assertRaisesRegex(ValueError, 'not the machine-owned'):
            self.execute('Private human plan')

    def test_readback_failure(self):
        with self.assertRaisesRegex(ValueError, 'readback'):
            self.execute(corrupt=True)


unittest.main()
