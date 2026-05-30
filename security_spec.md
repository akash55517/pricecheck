# Firebase Security Specification (PriceCheck)

## 1. Data Invariants
- Users can only read, create, update, and delete their own saved wishlist products. No user can view or alter another user's saved wishlist records.
- Users can only read, create, update, and delete their own search history entries.
- Valid IDs must match '^[a-zA-Z0-9_\-]+$' and be under 128 characters.
- Timestamp and price validations are strictly enforced. All values must have bounded, secure data sizes to prevent memory overflow or infinite recursion Denial of Wallet loops.

## 2. The "Dirty Dozen" Payloads (Security Penetration Test Cases)

1. **Spoofed User Registration**: Request to write a saved product with `userId` = "user1" while authenticated as "user2". (Expected: PERMISSION_DENIED)
2. **Infinite Data Overload (Name)**: Saving a product named with a 50KB description string to drain server memory. (Expected: PERMISSION_DENIED)
3. **Invalid ID Character Injection**: Request to write saved item under ID `product/id-with-slashes?special_characters$` to execute directory traversal logic. (Expected: PERMISSION_DENIED)
4. **Illegal Field Mutation**: Attempt to overwrite user search history and alter the `userId` field to a different UID. (Expected: PERMISSION_DENIED)
5. **No-Verify Auth Spoof**: A user with email verification set to `false` trying to access private sync portals. (Expected: PERMISSION_DENIED)
6. **Negative Price Exploit**: Writing a saved product where `lowPrice` is `-500` Rupees. (Expected: PERMISSION_DENIED)
7. **Time Inversion Attack**: Setting `savedAt` timestamp field containing plain text strings or future temporal entries bypasses. (Expected: PERMISSION_DENIED)
8. **Malicious Sibling Read**: Authenticated User B attempts to fetch Saved Wishlist items belonging to User A. (Expected: PERMISSION_DENIED)
9. **Global Collection Bulk Read**: Attempt to read list of all saved items across the entire Firestore database via `users/{userId}/saved` without query restrictions. (Expected: PERMISSION_DENIED)
10. **Shadow Field Injection**: Writing a `SavedProduct` payload containing unrecorded fields (e.g. `isVerifiedAdmin: true`) into User details. (Expected: PERMISSION_DENIED)
11. **Empty Text Insertion**: Saving a search history query item where `query` is an empty string. (Expected: PERMISSION_DENIED)
12. **Anonymous Write Attack**: Unauthenticated guest player attempting to write directly to Firestore storage collections. (Expected: PERMISSION_DENIED)

## 3. Test Runner Definition
The rules are validated locally and deployed securely using the standard firebase test compiler suite.
