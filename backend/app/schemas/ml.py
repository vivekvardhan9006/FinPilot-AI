from datetime import date
from typing import Literal
from pydantic import BaseModel, Field, ConfigDict


class TransactionInput(BaseModel):
    model_config = ConfigDict(extra="ignore")
    date: date
    type: Literal["income", "expense"]
    amount: float = Field(ge=0, le=100_000_000)


class BudgetInput(BaseModel):
    limit: float = Field(ge=0, le=100_000_000)


class GoalInput(BaseModel):
    targetAmount: float = Field(gt=0, le=1_000_000_000)
    savedAmount: float = Field(ge=0, le=1_000_000_000)


class ForecastRequest(BaseModel):
    transactions: list[TransactionInput] = Field(max_length=10000)
    period: Literal["7d", "30d", "3m"] = "30d"


class RiskRequest(BaseModel):
    transactions: list[TransactionInput] = Field(max_length=10000)
    budgets: list[BudgetInput] = Field(max_length=500)
    goals: list[GoalInput] = Field(max_length=500)
