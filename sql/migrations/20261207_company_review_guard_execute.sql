begin;

-- The company UPDATE trigger calls this read-only guard as the authenticated
-- user. Its result is still false unless the current database user is postgres
-- and the ownership transfer RPC has enabled its transaction-local flag.
grant execute on function private.sirket_sahiplik_devrinde_mi() to authenticated;

commit;
