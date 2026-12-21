from datetime import date, timedelta
from collections import defaultdict
import re
from app.services.prophet_service import build_expense_forecast
from app.services.risk_service import build_financial_health_score

def expense_agent(finances: dict) -> dict:
    tx=finances["transactions"]
    month=date.today().strftime("%Y-%m")
    rows=[x for x in tx if x.get("date","").startswith(month)]
    exp=[x for x in rows if x.get("type")=="expense"]
    inc=[x for x in rows if x.get("type")=="income"]
    cats=defaultdict(float)
    for x in exp: cats[x.get("category") or "Other"]+=x["amount"]
    return {"current_month_expenses":round(sum(x["amount"] for x in exp),2),
            "current_month_income":round(sum(x["amount"] for x in inc),2),
            "top_expense_categories":[{"category":k,"amount":round(v,2)} for k,v in sorted(cats.items(),key=lambda kv:kv[1],reverse=True)[:5]],
            "transactions_in_current_month":len(rows)}

def budget_agent(finances: dict) -> dict:
    tx=finances["transactions"]
    out=[]
    for b in finances["budgets"]:
        spend=sum(x["amount"] for x in tx if x.get("type")=="expense" and x.get("category")==b["category"] and (not b.get("start_date") or x.get("date","")>=b["start_date"]) and (not b.get("end_date") or x.get("date","")<=b["end_date"]))
        out.append({"category":b["category"],"limit":b["limit"],"recorded_spend":round(spend,2),"utilization_percent":round(spend/b["limit"]*100,1) if b["limit"] else None})
    return {"budget_analysis":out}

def goal_agent(finances: dict) -> dict:
    return {"savings_goal_analysis":[{"goal":g["title"],"progress_percent":round(g["saved"]/g["target"]*100,1) if g["target"] else 0,"amount_remaining":round(max(0,g["target"]-g["saved"]),2),"target_date":g["target_date"]} for g in finances["goals"]]}

def behavioral_agent(finances: dict) -> dict:
    today=date.today()
    current=today.strftime("%Y-%m")
    previous=(today.replace(day=1)-timedelta(days=1)).strftime("%Y-%m")
    def totals(month):
        rows=[x for x in finances["transactions"] if x.get("type")=="expense" and x.get("date","").startswith(month)]
        return sum(x["amount"] for x in rows)
    a,b=totals(current),totals(previous)
    change=((a-b)/b*100) if b else None
    return {"spending_pattern":{"current_month_expenses":round(a,2),"previous_calendar_month_expenses":round(b,2),"month_over_month_change_percent":round(change,1) if change is not None else None}}

def simulation_agent(message: str, finances: dict) -> dict:
    amounts=re.findall(r"(?:₹|rs\.?\s*)([\d,]+(?:\.\d{1,2})?)",message.lower())
    months=re.search(r"(\d{1,2})\s*(?:months?|mos?)",message.lower())
    if not amounts or not months: return {"simulation":"To simulate a savings target, include an amount (for example ₹100000) and a time period (for example 8 months)."}
    target=float(amounts[0].replace(",",""))
    n=max(1,int(months.group(1)))
    required=target/n
    return {"savings_simulation":{"target_amount":target,"months":n,"required_monthly_saving":round(required,2),"note":"Simple target divided evenly by months; excludes interest, inflation and changes in income/expenses."}}

def subscription_agent(finances: dict) -> dict:
    tx=[x for x in finances["transactions"] if x.get("type")=="expense"]
    buckets=defaultdict(list)
    for x in tx:
        key=(str(x.get("title","")).strip().lower(),str(x.get("amount",0)))
        if key[0]: buckets[key].append(x.get("date",""))
    matches=[]
    for (title,amount),dates in buckets.items():
        months={d[:7] for d in dates if d}
        if len(months)>=2:
            matches.append({"description":title,"amount":float(amount),"months_seen":sorted(months)})
    return {"possible_recurring_expenses":matches[:10],"note":"Pattern-based candidates only; verify whether each is actually a subscription."}

def run_specialists(agents: list[str], message: str, finances: dict) -> dict:
    results={}
    if "Expense Agent" in agents: results.update(expense_agent(finances))
    if "Budget Agent" in agents: results.update(budget_agent(finances))
    if "Goal Agent" in agents: results.update(goal_agent(finances))
    if "Behavioral Agent" in agents: results.update(behavioral_agent(finances))
    if "Simulation Agent" in agents: results.update(simulation_agent(message,finances))
    if "Subscription Agent" in agents: results.update(subscription_agent(finances))
    if "Forecast Agent" in agents:
        try:
            forecast=build_expense_forecast(
                [{"date":x["date"],"type":x["type"],"amount":x["amount"]} for x in finances["transactions"]],
                "30d"
            )
            results["expense_forecast"]={k:forecast.get(k) for k in ["status","total_predicted","average_daily","data_points","required","message","evaluation"] if k in forecast}
        except Exception as exc:
            results["expense_forecast"]={"status":"UNAVAILABLE","reason":str(exc)[:240]}
    if "Health Agent" in agents:
        try:
            health=build_financial_health_score(
                [{"date":x["date"],"type":x["type"],"amount":x["amount"]} for x in finances["transactions"]],
                [{"limit":b["limit"]} for b in finances["budgets"]],
                [{"targetAmount":g["target"],"savedAmount":g["saved"]} for g in finances["goals"]]
            )
            results["financial_health_model"]={k:health.get(k) for k in ["status","score","experimental","message","interpretation"] if k in health}
        except Exception as exc:
            results["financial_health_model"]={"status":"UNAVAILABLE","reason":str(exc)[:240]}
    return results
