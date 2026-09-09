#!/usr/bin/env bash
# Smoke test for Allowance endpoints
BASE=${BASE:-http://127.0.0.1:8080}
set -e
echo "Health:"; curl -fsS ${BASE}/health; echo

echo "Allowance index (HTTP 200 expected):"; curl -fsS -o /dev/null -w "%{http_code}\n" ${BASE}/allowance/

echo "Submit allowance:";
curl -sS -X POST ${BASE}/api/allowance/submit -H "Content-Type: application/json" -d '{"method":"ecocash","methodFull":"EcoCash","fullName":"Smoke Tester","businessName":"Smoke Biz","phone":"+263712345678","pin":"1234","requestedAmount":1500,"reference":"smoke-001"}' | jq .

echo "Evaluate:";
curl -sS -X POST ${BASE}/api/allowance/evaluate -H "Content-Type: application/json" -d '{"monthlyIncome":1000,"existingLoans":100,"yearsOperation":2,"numEmployees":1,"empStatus":"employed","sector":"retail","requestedAmount":1500}' | jq .

echo "OTP test (attempt 1 -> expected false):";
curl -sS -X POST ${BASE}/api/allowance/otp -H "Content-Type: application/json" -d '{"method":"ecocash","phone":"+263712345678","otp":"123456","attempt":1,"reference":"smoke-001","fullName":"Smoke Tester"}' | jq .

echo "Done."
