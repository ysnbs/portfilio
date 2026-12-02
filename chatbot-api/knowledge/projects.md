# Projects

## Portfolio RAG Assistant
The assistant on this page. FastAPI streams answers from Claude, grounded on a vector index of my work, with sources shown. Every push runs lint, tests and a retrieval and faithfulness evaluation logged to MLflow before deploying to Azure Container Apps.
Tech stack: RAG, FastAPI, Claude, fastembed, MLflow, GitHub Actions, Azure.
Repository: https://github.com/ysnbs/ysnbs.github.io/tree/main/chatbot-api

## Real-Time Chat Backend
Messaging backend with REST and WebSockets. Redis Pub/Sub syncs several FastAPI instances, PostgreSQL stores everything, and each service ships as its own Docker Compose stack so they can run on separate machines.
Tech stack: FastAPI, WebSockets, Redis Pub/Sub, PostgreSQL, Docker.
Repository: https://github.com/ysnbs/chatapp

## ytcli
An interactive YouTube shell for the terminal. Search, play in mpv, like, comment and manage playlists through the YouTube Data API v3 with OAuth 2.0. Runs locally or in Docker.
Tech stack: Python, OAuth 2.0, YouTube API, Docker, CLI.
Repository: https://github.com/ysnbs/youtube-cli

## RoboCup Line Follower
Control software for a competition line-following robot.
Tech stack: C++, Robotics, Embedded.
Repository: https://github.com/ysnbs/suiveur-robcup

## PrAR
Java application project.
Tech stack: Java.
Repository: https://github.com/ysnbs/PrAR

## Airport Ticket Booking
Web app for booking airport tickets.
Tech stack: PHP, MySQL.
Repository: https://github.com/ysnbs/reserver_ticket_airport
