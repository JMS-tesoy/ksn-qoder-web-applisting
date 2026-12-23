-- ensure_agent_services seeds BST-2001 and BST-2002 per agent, so new boost
-- ids must start after them.
-- Rollback: alter sequence public.agent_boost_seq restart with 2002;

alter sequence public.agent_boost_seq restart with 2003;
