// CloudFront Function (cloudfront-js-2.0), viewer-request event.
// Deployed as "rol-church-redirect" on distribution E3T0LOM52WUO80 (rol.church, www.rol.church).
// Sends every request to the church's Planning Center Church Center site with a 301,
// mapping the old Astro site's main sections to their Church Center equivalents.
var TARGET = 'https://rolhenry.churchcenter.com';

var MAP = [
  ['/events', '/calendar'],
  ['/calendar', '/calendar'],
  ['/groups', '/groups'],
  ['/give', '/giving'],
  ['/giving', '/giving'],
  ['/registrations', '/registrations'],
  ['/directory', '/directory']
];

function handler(event) {
  var uri = (event.request.uri || '/').toLowerCase();
  var dest = '/home';
  for (var i = 0; i < MAP.length; i++) {
    var p = MAP[i][0];
    if (uri === p || uri.indexOf(p + '/') === 0) { dest = MAP[i][1]; break; }
  }
  return {
    statusCode: 301,
    statusDescription: 'Moved Permanently',
    headers: {
      'location': { value: TARGET + dest },
      'cache-control': { value: 'public, max-age=3600' },
      'strict-transport-security': { value: 'max-age=31536000' }
    }
  };
}
