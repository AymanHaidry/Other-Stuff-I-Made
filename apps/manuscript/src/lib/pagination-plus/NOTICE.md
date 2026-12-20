# Pagination engine notice

This directory contains a locally maintained copy of the MIT-licensed
`tiptap-pagination-plus` extension (original package by Romik Makavana).

The page-count stabilization change is based on upstream PR #41 by AtnagulovID:
https://github.com/RomikMakavana/tiptap-pagination-plus/pull/41

It replaces the unstable last-page-frame gap calculation with a sum of actual
document-child heights, skips ProseMirror decoration widgets, and caps generated
page decorations to prevent a runaway layout loop.

See LICENSE for the upstream package's MIT license.
