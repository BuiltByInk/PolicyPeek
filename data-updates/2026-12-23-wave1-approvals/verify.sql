-- Verify all 8 tools are published and their pending_checks rows are approved.
SELECT COUNT(*) AS total_tools FROM tools;
SELECT domain, name, compliance_status, verified
FROM tools
WHERE domain IN ('raycast.com','cohere.com','recraft.ai','rev.com','tealhq.com','asana.com','retool.com','spellbook.com')
ORDER BY domain;
SELECT id, domain, status FROM pending_checks WHERE id IN (264, 265, 273, 280, 283, 286, 309, 311) ORDER BY id;
