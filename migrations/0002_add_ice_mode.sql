-- Migration 0002: Add optional ICE (In Case of Emergency) visibility flag on users

ALTER TABLE users ADD COLUMN ice_always_visible INTEGER NOT NULL DEFAULT 0;

