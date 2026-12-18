// CloudFront Function (cloudfront-js-2.0), viewer-request. "rol-church-site": used by the rol.church
// (E3T0LOM52WUO80) and dev.rol.church distributions. Sends www.rol.church to https://rol.church (same
// path + query); everything else passes through to the S3 website bucket. Source: infra/site/site-fn.js
function handler(event) {
  var req = event.request;
  var host = (req.headers.host && req.headers.host.value || '').toLowerCase();
  if (host === 'www.rol.church') {
    var qs = [];
    for (var k in req.querystring) {
      var q = req.querystring[k];
      if (q.multiValue) { for (var i = 0; i < q.multiValue.length; i++) qs.push(k + '=' + q.multiValue[i].value); }
      else qs.push(q.value === '' ? k : k + '=' + q.value);
    }
    return { statusCode: 301, statusDescription: 'Moved Permanently', headers: {
      'location': { value: 'https://rol.church' + req.uri + (qs.length ? '?' + qs.join('&') : '') },
      'cache-control': { value: 'public, max-age=3600' },
      'strict-transport-security': { value: 'max-age=31536000' } } };
  }
  return req;
}
