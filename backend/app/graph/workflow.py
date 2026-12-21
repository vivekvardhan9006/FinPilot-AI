"""LangGraph orchestration for FINPILOT's specialist financial agents."""
from typing import TypedDict
import json
from app.services.chat_service import (
    choose_specialists, qwen_plan, get_user_finances, build_financial_context,
    retrieve_knowledge, gemini_answer
)
from app.agents.registry import run_specialists

class ChatState(TypedDict, total=False):
    message: str
    history: list[dict]
    token: str
    finances: dict
    context: str
    agents: list[str]
    specialist_results: dict
    sources: list[dict]
    answer: str
    mode: str

async def _plan(state: ChatState) -> ChatState:
    plan=await qwen_plan(state["message"],state.get("history",[]))
    return {"agents":plan["agents"] if plan else choose_specialists(state["message"])}

async def _load_context(state: ChatState) -> ChatState:
    finances=await get_user_finances(state["token"])
    context,_=build_financial_context(finances)
    return {"finances":finances,"context":context}

async def _run_agents(state: ChatState) -> ChatState:
    results=run_specialists(state.get("agents",[]),state["message"],state["finances"])
    return {"specialist_results":results}

async def _retrieve(state: ChatState) -> ChatState:
    if "RAG Agent" not in state.get("agents",[]): return {"sources":[]}
    return {"sources":await retrieve_knowledge(state["message"])}

async def _respond(state: ChatState) -> ChatState:
    combined=json.loads(state["context"])
    combined["specialist_agent_results"]=state.get("specialist_results",{})
    answer,mode=await gemini_answer(
        state["message"],state.get("history",[]),json.dumps(combined,ensure_ascii=False),
        state.get("agents",[]),state.get("sources",[])
    )
    return {"answer":answer,"mode":mode}

async def run_chat_graph(message: str, history: list[dict], token: str) -> dict:
    initial: ChatState={"message":message,"history":history[-10:],"token":token}
    try:
        from langgraph.graph import StateGraph, START, END
        graph=StateGraph(ChatState)
        for name,node in [("plan",_plan),("load_context",_load_context),("run_agents",_run_agents),("retrieve",_retrieve),("respond",_respond)]:
            graph.add_node(name,node)
        graph.add_edge(START,"plan")
        graph.add_edge("plan","load_context")
        graph.add_edge("load_context","run_agents")
        graph.add_edge("run_agents","retrieve")
        graph.add_edge("retrieve","respond")
        graph.add_edge("respond",END)
        result=await graph.compile().ainvoke(initial)
    except ImportError:
        result={}
        for node in [_plan,_load_context,_run_agents,_retrieve,_respond]:
            result.update(await node({**initial,**result}))
    return {
        "answer":result["answer"],
        "agents_used":result.get("agents",[]),
        "sources":[{"title":s.get("title","Financial education resource"),"organization":s.get("organization"),"url":s.get("url"),"excerpt":s.get("text","")[:400]} for s in result.get("sources",[])],
        "data_as_of":result.get("finances",{}).get("as_of",""),
        "mode":result.get("mode","rules-fallback"),
    }
