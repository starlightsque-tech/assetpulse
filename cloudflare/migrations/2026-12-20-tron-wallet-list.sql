-- Track the receiving wallet on each TRC20 deposit intent so switching the active
-- admin wallet doesn't strand pending intents created with the previous address.
ALTER TABLE deposit_intents ADD COLUMN wallet_address TEXT;
