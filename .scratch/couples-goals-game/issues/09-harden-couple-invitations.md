# 09: Harden couple invitations and recovery

**What to build:** Help partners choose who creates the private couple space and who joins it. If both create spaces by mistake, let them pair using their original accounts without losing data.

**Blocked by:** 08: Give the game its illustrated interface

**Category:** enhancement

**Status:** ready-for-agent

- [x] Before either action, Brazilian Portuguese instructions explain that only one partner creates a space and shares the one-time code manually. The other enters the code to join.
- [x] A person can return from the create-space confirmation and choose to enter a code before creating a space.
- [x] If both created separate empty spaces, a sole member can enter the partner's code while signed in. Their old invite stops working. Both accounts can access shared objectives.
- [x] Invalid or used codes preserve membership and data. The server rejects switching from a space with another member or saved objectives or activities.
- [x] Browser and API tests cover recovery, rejection, one-time codes, and private data access.

**Implementation:** complete

## Comments

The recovery request locks both spaces and consumes the target invitation in one transaction. Only empty, single-member spaces can be removed during recovery. No schema change was required.

All 13 Django API tests and 6 Playwright browser tests pass locally.
