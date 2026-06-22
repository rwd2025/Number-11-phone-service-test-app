# SBA-A001-RWD-MASTER-015 Wire-Up Notes

Built on the confirmed working Build 011 baseline.

## Build 012
- Invoice signature pad
- Invoice photo attachments
- Work order photo attachments
- Job status workflow: New, Scheduled, In Progress, Waiting Parts, Completed, Invoiced, Paid, Urgent

## Build 013
- Dispatcher lead wiring
- Twilio settings placeholders
- Twilio test payload button
- Roadside red flashing alert and sound test

## Build 014
- Schedule/job workflow panel
- Dispatcher lead creates Customer -> Schedule -> Work Order
- Work Order -> Invoice connection preserved from Build 011

## Build 015
- Settings Test Center
- Storage/sound/Twilio/demo workflow tests
- AI chat routes hidden from visible UI
- Cache/title/manifest updated for new repo deployment

## Important
Twilio is not live until a backend webhook URL is deployed and added in Twilio phone number settings.
This build wires the app-side flow and test controls.
