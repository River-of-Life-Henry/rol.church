#!/usr/bin/env bash
# Upload a built site (dist/) to its S3 website bucket and clear the CloudFront cache.
#
#   scripts/deploy-s3.sh dev    # dist built with SITE_URL=https://dev.rol.church
#   scripts/deploy-s3.sh prod   # dist built with SITE_URL=https://rol.church
#
# Used by .github/workflows/deploy.yml (push to main → dev, tag → prod). Needs AWS credentials
# (AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY, or AWS_PROFILE=rol locally). Hosting: infra/site/README.md
set -euo pipefail

case "${1:-}" in
  dev)  BUCKET=dev.rol.church; DIST_ID=E2IL3PK4E8RZKA ;;
  prod) BUCKET=rol.church;     DIST_ID=E3T0LOM52WUO80 ;;
  *) echo "usage: $0 dev|prod" >&2; exit 2 ;;
esac
export AWS_DEFAULT_REGION=us-east-2   # both buckets live in us-east-2
DIR="${DIST_DIR:-dist}"
[ -f "$DIR/index.html" ] || { echo "no $DIR/index.html: build first" >&2; exit 1; }

# GitHub Pages leftovers have no meaning on S3
rm -f "$DIR/CNAME" "$DIR/.nojekyll"
find "$DIR" -name .DS_Store -delete

# 1) Fingerprinted assets first (never change once built), so new pages never point at a missing file
if [ -d "$DIR/_astro" ]; then
  aws s3 sync "$DIR/_astro/" "s3://$BUCKET/_astro/" --only-show-errors \
    --cache-control "public, max-age=31536000, immutable"
fi
# 2) Everything else: short cache so updates show within minutes; remove files no longer built
#    (old _astro files are kept: pages cached in browsers may still ask for them)
aws s3 sync "$DIR/" "s3://$BUCKET/" --only-show-errors --delete --exclude "_astro/*" \
  --cache-control "public, max-age=300"

# 3) Clear CloudFront's cache so the new pages are served right away
aws cloudfront create-invalidation --distribution-id "$DIST_ID" --paths "/*" \
  --query 'Invalidation.[Id,Status]' --output text
echo "Deployed $DIR to s3://$BUCKET (CloudFront $DIST_ID)"
