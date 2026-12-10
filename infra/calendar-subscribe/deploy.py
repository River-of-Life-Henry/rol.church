#!/usr/bin/env python3
"""Build and deploy https://ca.rol.church, the calendar subscribe page.

    AWS_PROFILE=rol python3 infra/calendar-subscribe/deploy.py          # build + deploy
    python3 infra/calendar-subscribe/deploy.py --build                  # build only (out/)

page.html + the feed address (FEED_PATH in src/utils/calendar.ts) + the logo become one
CloudFront Function that answers every request. CloudFormation stack: rol-calendar-subscribe
(certificate, function, distribution, DNS). See infra/CLAUDE.md.
"""
import base64, json, re, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
HOST, ZONE, STACK = 'ca.rol.church', 'Z09450921BDTVHGC7PXAE', 'rol-calendar-subscribe'
OUT = HERE / 'out'

feed = re.search(r"FEED_PATH =\s*'([^']+)'", (ROOT / 'src/utils/calendar.ts').read_text()).group(1)
logo = base64.b64encode((ROOT / 'public/logo-icon.webp').read_bytes()).decode()
src = (HERE / 'page.html').read_text().replace('__FEED__', feed)
# The logo is used twice; store it once (a CloudFront Function may be 10 KB at most)
code = f"""var L='{logo}';
var P={json.dumps(src, ensure_ascii=True)};
function handler(event){{
  return {{statusCode:200,statusDescription:'OK',headers:{{
    'content-type':{{value:'text/html; charset=utf-8'}},
    'cache-control':{{value:'public, max-age=300'}},
    'strict-transport-security':{{value:'max-age=31536000'}},
    'x-content-type-options':{{value:'nosniff'}}}},
    body:P.split('__LOGO__').join(L)}};
}}
"""
size = len(code.encode())
print(f'function: {size} bytes of 10240')
if size > 10240:
    sys.exit('Too big for a CloudFront Function: shorten page.html or the logo')

template = {
    'AWSTemplateFormatVersion': '2010-09-09',
    'Description': f'{HOST}: subscribe page for the Planning Center calendar feed',
    'Resources': {
        'Certificate': {'Type': 'AWS::CertificateManager::Certificate', 'Properties': {
            'DomainName': HOST, 'ValidationMethod': 'DNS',
            'DomainValidationOptions': [{'DomainName': HOST, 'HostedZoneId': ZONE}]}},
        'Page': {'Type': 'AWS::CloudFront::Function', 'Properties': {
            'Name': STACK, 'AutoPublish': True, 'FunctionCode': code,
            'FunctionConfig': {'Comment': f'{HOST} subscribe page', 'Runtime': 'cloudfront-js-2.0'}}},
        'Distribution': {'Type': 'AWS::CloudFront::Distribution', 'Properties': {'DistributionConfig': {
            'Enabled': True, 'IPV6Enabled': True, 'HttpVersion': 'http2and3', 'PriceClass': 'PriceClass_100',
            'Comment': f'{HOST} calendar subscribe page', 'Aliases': [HOST],
            # Required by CloudFront but never reached: the function answers everything
            'Origins': [{'Id': 'unused', 'DomainName': 'rolhenry.churchcenter.com',
                         'CustomOriginConfig': {'OriginProtocolPolicy': 'https-only'}}],
            'DefaultCacheBehavior': {
                'TargetOriginId': 'unused', 'ViewerProtocolPolicy': 'redirect-to-https', 'Compress': True,
                'CachePolicyId': '658327ea-f89d-4fab-a63d-7e88639e58f6',  # Managed-CachingOptimized
                'FunctionAssociations': [{'EventType': 'viewer-request',
                                          'FunctionARN': {'Fn::GetAtt': ['Page', 'FunctionARN']}}]},
            'ViewerCertificate': {'AcmCertificateArn': {'Ref': 'Certificate'},
                                  'SslSupportMethod': 'sni-only', 'MinimumProtocolVersion': 'TLSv1.2_2021'}}}},
        **{f'Dns{t}': {'Type': 'AWS::Route53::RecordSet', 'Properties': {
            'HostedZoneId': ZONE, 'Name': HOST, 'Type': t, 'AliasTarget': {
                'DNSName': {'Fn::GetAtt': ['Distribution', 'DomainName']},
                'HostedZoneId': 'Z2FDTNDATAQYW2'}}} for t in ('A', 'AAAA')},
    },
    'Outputs': {'Domain': {'Value': {'Fn::GetAtt': ['Distribution', 'DomainName']}}},
}
OUT.mkdir(exist_ok=True)
(OUT / 'function.js').write_text(code)
(OUT / 'index.html').write_text(src.replace('__LOGO__', logo))
(OUT / 'template.json').write_text(json.dumps(template, indent=1))
if '--build' not in sys.argv:
    subprocess.run(['aws', 'cloudformation', 'deploy', '--region', 'us-east-1', '--stack-name', STACK,
                    '--template-file', str(OUT / 'template.json'), '--no-fail-on-empty-changeset'], check=True)
    print(f'Live: https://{HOST}')
