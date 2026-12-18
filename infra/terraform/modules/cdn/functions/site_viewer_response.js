// Default behavior, viewer-response (cloudfront-js-2.0).
//
// Gives the "not found" page its real status. S3 serves
// /_routes/404.html with a 200, like any object; deploy-frontend.sh uploads it
// with the metadata http-status=404, which arrives here as a header. The
// header, not the URI, carries the signal: it belongs to the object whatever
// path the visitor asked for. CloudFront skips this function when S3 itself
// answers with an error (a missing asset is already a 404).
var STATUS_HEADER = 'x-amz-meta-http-status';

function handler(event) {
  var response = event.response;
  var status = response.headers[STATUS_HEADER];
  if (status && status.value === '404') {
    response.statusCode = 404;
    response.statusDescription = 'Not Found';
    delete response.headers[STATUS_HEADER];
  }
  return response;
}
