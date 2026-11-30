#!/usr/bin/env python3
"""Check contact throttling on a disposable stack; all submitted bodies are invalid."""
import argparse
import json
import ssl
from urllib.error import HTTPError
from urllib.request import HTTPSHandler, ProxyHandler, Request, build_opener


def check(base, ca_file):
    opener = build_opener(ProxyHandler({}), HTTPSHandler(context=ssl.create_default_context(cafile=ca_file)))
    attempt = 0

    def post(path):
        nonlocal attempt
        attempt += 1
        request = Request(base.rstrip('/') + path, data=b'{}', headers={
            'Content-Type': 'application/json', 'X-Forwarded-For': f'203.0.113.{attempt}',
        })
        try:
            response = opener.open(request, timeout=10)
        except HTTPError as error:
            response = error
        with response:
            response.read()
            return response.status, response.headers

    for _ in range(5):
        assert post('/api/contact-form')[0] in [400, 429]
    for path in ['/api/contact-form', '/api/contact-form/', '/api/CONTACT-FORM', '/api/%63ontact-form']:
        status, headers = post(path)
        assert status == 429, f'Throttling bypass at {path}: {status}'
        assert headers.get('Retry-After') == '60'
    with opener.open(base.rstrip('/') + '/api/projets', timeout=10) as response:
        assert isinstance(json.load(response), list), 'Contact throttling affected other API routes'
    print('Contact throttle checks passed: URL variants, spoofed forwarding header, Retry-After, unaffected content API.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    parser.add_argument('--ca-file')
    args = parser.parse_args()
    check(args.url, args.ca_file)
