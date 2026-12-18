#!/bin/bash
# The comment marks the rule as an automatic ban, for unban_ips.sh to lift the next night.
ufw deny from "$1" to any comment "mkpc-ban $(date +%F)"
