# Brief: count the "Start free trial" and "Get the free app" buttons

29 December 2026. Website repo. Replaces `claude/brief-website-download-tracking-15-dec-2026.md`. Do not build the older one.

## Problem

Store badges already send `app_download_click`. The "Start free trial", "Get the free app" and "Start 14-day free trial" buttons do not, including the one on `/place/` pages.

## Change

- Call the existing `trackDownload` when one of these buttons is clicked and its link goes straight to the App Store or Google Play.
- Use the same `store` values the badges send now.
- `location`: `header` for the header button, `body` for buttons in page content, `venue` for the place page button.
- Do not count clicks that only scroll or link to `/#download`. The badge click that follows is already counted, and desktop visits would inflate the figure.
- If the place page button does not use the same store link logic as the others, say so before changing where it goes.

## Leave alone

Event name, parameter names, existing values, GTM and Plausible. No `page` parameter: GA4 already records the page on every event. A click handler on place pages is fine, but the prerendered HTML and SEO content must not change.

## Check

On an iPhone and an Android phone, click each button once and confirm one `app_download_click` in GA4 DebugView with the right `store` and `location`. Then click a badge and confirm it still counts once.
