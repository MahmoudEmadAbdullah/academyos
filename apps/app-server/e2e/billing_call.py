import json
import urllib.error
import urllib.request

from lib import API


def call(query, variables=None, platform=None, token=None, api=API):
    headers = {'content-type': 'application/json'}
    if token:
        headers['authorization'] = f'Bearer {token}'
    if platform:
        headers['x-platform'] = platform
    req = urllib.request.Request(api, json.dumps({'query': query, 'variables': variables or {}}).encode(), headers)
    try:
        body = json.loads(urllib.request.urlopen(req).read())
    except urllib.error.HTTPError as e:
        body = json.loads(e.read())
    error = (body.get('errors') or [None])[0]
    ext = (error or {}).get('extensions', {})
    return body.get('data'), (ext.get('code') if error else None), ext.get('details') or {}, (error or {}).get('message')
