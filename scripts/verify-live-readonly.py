"""GET-only live release smoke. Never submits forms, authenticates, sends mail or charges.
Run on GitHub-hosted runner (workspace outbound access may not reach deployed hosts).
"""
import time
import urllib.request
import urllib.error


def get(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'DM-ReadOnly-Release-Check'}), timeout=25) as r:
            assert r.status == 200, 'HTTP status not 200'
            return r.read(2000000).decode('utf-8')
    except urllib.error.HTTPError as error:
        raise ValueError(f'{url}: HTTP {error.code}') from None
    except (urllib.error.URLError, TimeoutError):
        raise ValueError(f'{url}: connection unavailable') from None


def check():
    public = get('https://dmwebservices.co.uk/')
    assert 'name="service"' in public and 'formsubmit.co/danny@dmwebservices.co.uk' in public, 'Public offer/intake not found'
    thanks = get('https://dmwebservices.co.uk/thanks.html')
    assert 'not an order confirmation or proof of inbox delivery' in thanks, 'Confirmation wording not current'
    # Exact production hostname comes from the Cloudflare check preview suffix, not project display name.
    studio = 'https://dm-studio-cqa.pages.dev'
    shell = get(studio + '/')
    assert 'studio-booting' in shell and 'services.js' in shell and 'care.js' in shell, 'Current Studio shell not deployed at expected project URL'
    assert 'Service delivery' in get(studio + '/services.js'), 'Service desk asset missing'
    assert 'DM Web Services' in get(studio + '/operations/services/delivery-pack.md'), 'Delivery pack missing'
    assert '<form' in get(studio + '/login/'), 'Login page missing'
    print('PASS: public intake/confirmation and Studio shell/assets/login respond with expected release markers. GET only. No owner login, RLS, inbox or payment verification implied.')


if __name__ == '__main__':
    for attempt in range(8):
        try:
            check()
            break
        except Exception as error:
            print('::notice::GET-only release check: ' + str(error), flush=True)
            if attempt == 7:
                raise SystemExit('Live smoke did not verify expected release. Check Pages deployment/custom host and rerun; no live writes were made.')
            print('Deployment not yet verified; retrying GET-only checks in 30 seconds.')
            time.sleep(30)
