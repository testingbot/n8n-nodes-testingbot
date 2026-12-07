# Changelog

## 0.1.0

First release.

- **TestingBot** node with the resources Test (Get, Get Many, Update, Stop, Delete), Build (Get Many, Get Tests, Delete), Browser (Get Many), Device (Get Many, Get Available), Storage (Upload, Get, Get Many, Delete), Screenshot (Create, Get, Get Many) and Tunnel (Get Many, Delete). Usable as an AI Agent tool.
- **TestingBot Trigger** node that starts a workflow when a test finishes, with Failed Tests Only, Grid and Name Filter options. Creates and removes its TestingBot webhook with the workflow and verifies the signature of every delivery.
- **TestingBot API** credential (API key and secret), tested against `GET /v1/user`.
