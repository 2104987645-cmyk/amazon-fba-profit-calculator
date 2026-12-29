# Authorized document import

1. Obtain permission to republish the source documents and a valid source download verification code.
2. In the repository Settings → Secrets and variables → Actions, create the repository secret `AMZLINK_DOWNLOAD_CODE`. Do not put the code in source files or logs.
3. On the Actions run for “Import authorized operations documents” on `v3-core-rebuild`, choose “Re-run all jobs”. A push changing the workflow on that branch also starts it. Manual dispatch requires the workflow to be present on the default branch.
4. The job verifies with the source, checks each downloaded file's size, creates bounded ZIP archives, uploads them to a new GitHub Release, and publishes a searchable manifest on `v3-core-rebuild`. The website reads that branch's manifest.
5. If verification, downloading or upload fails, the job stops. A failed upload may leave a draft release; inspect it before retrying. The job never executes downloaded files.

The source must permit the download volume and the verification code must be authorized for this use. GitHub Pages is not used to host the document binaries. Downloads are grouped into ZIP archives; the website shows each original filename within its archive. No files are copied until the verification secret is configured.
