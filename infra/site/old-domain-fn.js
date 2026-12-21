// CloudFront Function (cloudfront-js-2.0), viewer-request. "rol-church-old-domain": used by the
// riveroflifeupc.church distribution (E36X9P1Z31Y566). rol.church is the primary address (David,
// 2026-12-21): every request goes to https://rol.church with a 301, same path + query.
function handler(event) {
  var req = event.request;
  var qs = [];
  for (var k in req.querystring) {
    var q = req.querystring[k];
    if (q.multiValue) { for (var i = 0; i < q.multiValue.length; i++) qs.push(k + '=' + q.multiValue[i].value); }
    else qs.push(q.value === '' ? k : k + '=' + q.value);
  }
  return { statusCode: 301, statusDescription: 'Moved Permanently', headers: {
    'location': { value: 'https://rol.church' + req.uri + (qs.length ? '?' + qs.join('&') : '') },
    'cache-control': { value: 'public, max-age=3600' } } };
}
