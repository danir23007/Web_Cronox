async (page) => { await page.unrouteAll({behavior:'ignoreErrors'}); await page.setExtraHTTPHeaders({'Cache-Control':'no-cache'}); return 'Public production assets, no image routing'; }
