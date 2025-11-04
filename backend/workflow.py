"""
LangGraph Workflow for Coffee Quote Generation
Implements interrupt/resume pattern with human-in-the-loop approval/edit flow
"""

from typing import Optional
from typing_extensions import TypedDict, NotRequired
from pydantic import BaseModel, Field
from langchain_openai import ChatOpenAI
from langgraph.graph import StateGraph, END
from langgraph.types import interrupt
from trustcall import create_extractor


# Define QuoteInput for extraction - only fields we want to extract from user input
class QuoteInput(BaseModel):
    """Input schema for extracting quote details from user input"""
    customer_name: str = Field(
        ...,
        description="The full name of the customer requesting the quote"
    )
    coffee_type: str = Field(
        ...,
        description="The type or variety of coffee (e.g., Colombian, Arabica, Robusta)"
    )
    quantity_kg: float = Field(
        ...,
        description="The quantity of coffee in kilograms"
    )


# Define QuoteState for full workflow state (including internal fields)
class QuoteState(BaseModel):
    """State schema for quote generation workflow"""
    customer_name: str = Field(
        default="",
        description="The full name of the customer requesting the quote"
    )
    coffee_type: str = Field(
        default="",
        description="The type or variety of coffee (e.g., Colombian, Arabica, Robusta)"
    )
    quantity_kg: float = Field(
        default=0.0,
        description="The quantity of coffee in kilograms"
    )
    price_total: float = Field(
        default=0.0,
        description="The total price calculated as quantity_kg * 20.0"
    )
    user_action: Optional[str] = Field(
        default=None,
        description="User decision: 'approve' to finalize quote, 'edit' to request changes"
    )
    status: str = Field(
        default="draft",
        description="Quote status: 'draft', 'edited', or 'approved'"
    )
    welcome_message: Optional[str] = Field(
        default=None,
        description="Welcome message explaining the quote generation system"
    )
    formatted_quote_message: Optional[str] = Field(
        default=None,
        description="Formatted quote message for customer display"
    )
    approval_request_message: Optional[str] = Field(
        default=None,
        description="Message asking customer for approval or edit decision"
    )
    input_instruction_message: Optional[str] = Field(
        default=None,
        description="Instruction message shown to user before they provide input at interrupt"
    )


# Define TypedDict for LangGraph StateGraph (required for state schema)
class QuoteStateTypedDict(TypedDict):
    """TypedDict state schema for LangGraph StateGraph"""
    customer_name: str
    coffee_type: str
    quantity_kg: float
    price_total: float
    user_action: NotRequired[Optional[str]]
    status: str
    welcome_message: NotRequired[Optional[str]]
    formatted_quote_message: NotRequired[Optional[str]]
    approval_request_message: NotRequired[Optional[str]]
    input_instruction_message: NotRequired[Optional[str]]


# Convert Pydantic model to dict-compatible state for LangGraph
def state_to_dict(state: QuoteState) -> dict:
    """Convert QuoteState to dict for LangGraph state updates"""
    return state.model_dump(exclude_none=True)


def dict_to_state(state_dict: dict) -> QuoteState:
    """Convert dict to QuoteState"""
    return QuoteState(**state_dict)


def welcome_node(state: dict) -> dict:
    """
    Initial node that greets the user and explains the purpose of the graph
    """
    welcome_message = (
        "Welcome to the Coffee Quote Generation System! "
        "This system helps you generate quotes for coffee exports. "
        "Please provide your quote details including customer name, coffee type, and quantity."
    )
    return {
        "welcome_message": welcome_message
    }


def prepare_input_instruction(state: dict) -> dict:
    """
    Prepares the instruction message for user input collection.
    This message will be shown to the user before they provide input.
    """
    # Check if this is an edit (existing state has customer_name) or initial input
    current_state = dict_to_state(state)
    is_edit = current_state.customer_name != ""
    
    # Create instruction message for user
    if is_edit:
        instruction_message = "What changes would you like to make to the quote? Please describe the changes (e.g., 'Change quantity to 75kg'):"
    else:
        instruction_message = "Please provide your quote details. Include: customer name, coffee type, and quantity in kg (e.g., 'I need 50kg of Colombian coffee for customer John Doe'):"
    
    # Store instruction message in state - this will be checkpointed and available to frontend
    return {
        "input_instruction_message": instruction_message
    }


def collect_input(state: dict) -> dict:
    """
    Interrupts to wait for user input, then extracts structured data using trustcall.
    The instruction_message is already in state from prepare_input_instruction.
    """
    current_state = dict_to_state(state)
    
    # Check if this is an edit (existing state has customer_name) or initial input
    is_edit = current_state.customer_name != ""
    
    # Pause execution and wait for user to provide input
    # The frontend will display input_instruction_message from state when interrupt happens
    user_input = interrupt("collect_input")
    # user_input will be the string provided when resumed
    
    # Initialize LLM and create trustcall extractor using QuoteInput (only extractable fields)
    llm = ChatOpenAI(model="gpt-4o-mini", temperature=0)
    extractor = create_extractor(
        llm,
        tools=[QuoteInput],
        tool_choice="any",
        enable_inserts=True
    )
    
    if is_edit:
        # Edit mode: Use trustcall's existing parameter to update only changed fields
        # Create QuoteInput from current state for existing parameter
        existing_input = QuoteInput(
            customer_name=current_state.customer_name,
            coffee_type=current_state.coffee_type,
            quantity_kg=current_state.quantity_kg
        )
        result = extractor.invoke({
            "messages": [{
                "role": "user",
                "content": f"Update the quote based on: {user_input}"
            }],
            "existing": {"QuoteInput": existing_input.model_dump()}
        })
        # Extract updated QuoteInput from trustcall response
        updated_input = result["responses"][0]  # QuoteInput object
        # Update state with extracted fields, keeping other fields unchanged
        return {
            "customer_name": updated_input.customer_name,
            "coffee_type": updated_input.coffee_type,
            "quantity_kg": updated_input.quantity_kg,
            "status": "edited"
        }
    else:
        # Initial extraction: Extract all required fields
        result = extractor.invoke({
            "messages": [{
                "role": "user",
                "content": f"Extract quote information from: {user_input}"
            }]
        })
        # Extract QuoteInput from trustcall response
        extracted = result["responses"][0]  # QuoteInput object
        return {
            "customer_name": extracted.customer_name,
            "coffee_type": extracted.coffee_type,
            "quantity_kg": extracted.quantity_kg,
            "status": "draft"
        }


def generate_quote(state: dict) -> dict:
    """
    Calculates the total price based on quantity
    """
    current_state = dict_to_state(state)
    quantity = current_state.quantity_kg
    price_total = quantity * 20.0  # $20/kg
    
    return {
        "price_total": price_total,
        "status": "draft" if current_state.status != "edited" else "edited"
    }


def format_quote_for_customer(state: dict) -> dict:
    """
    Formats the generated quote into a customer-friendly message for display
    """
    current_state = dict_to_state(state)
    
    # Create a customer-friendly formatted quote message (hardcoded formatting)
    formatted_message = (
        f"📋 Quote Summary\n\n"
        f"Customer: {current_state.customer_name}\n"
        f"Coffee Type: {current_state.coffee_type}\n"
        f"Quantity: {current_state.quantity_kg} kg\n"
        f"Price per kg: $20.00\n"
        f"Total Price: ${current_state.price_total:.2f}\n"
    )
    return {
        "formatted_quote_message": formatted_message
    }


def prepare_approval_request(state: dict) -> dict:
    """
    Prepares the approval request message for the user.
    This message will be shown to the user before they make a decision.
    """
    current_state = dict_to_state(state)
    
    # Create approval request message
    approval_message = (
        f"{current_state.formatted_quote_message}\n\n"
        f"Please review the quote above. Would you like to:\n"
        f"- Approve this quote (respond with 'approve')\n"
        f"- Request changes (respond with 'edit')"
    )
    
    # Store approval message in state - this will be checkpointed and available to frontend
    return {
        "approval_request_message": approval_message
    }


def review_quote(state: dict) -> dict:
    """
    Interrupts to wait for user's approval/edit decision.
    The approval_request_message is already in state from prepare_approval_request.
    """
    # Pause execution and wait for customer decision (approve or edit)
    # The frontend will display approval_request_message from state when interrupt happens
    user_action = interrupt("review_quote")
    # user_action will be "approve" or "edit" when resumed
    return {
        "user_action": user_action
    }


def route_decision(state: dict) -> str:
    """
    Routing function for conditional edge from review_quote.
    Returns string for conditional edge routing based on user_action.
    """
    current_state = dict_to_state(state)
    user_action = current_state.user_action or "approve"
    
    if user_action == "edit":
        return "edit"  # Route to collect_input to get edit changes
    else:
        return "approve"  # Route to finalize_quote


def finalize_quote(state: dict) -> dict:
    """
    Finalizes the quote with approved status
    """
    return {"status": "approved"}


# Build the StateGraph with proper state schema
graph = StateGraph(QuoteStateTypedDict)

# Add all nodes
graph.add_node("welcome_node", welcome_node)
graph.add_node("prepare_input_instruction", prepare_input_instruction)
graph.add_node("collect_input", collect_input)
graph.add_node("generate_quote", generate_quote)
graph.add_node("format_quote_for_customer", format_quote_for_customer)
graph.add_node("prepare_approval_request", prepare_approval_request)
graph.add_node("review_quote", review_quote)
graph.add_node("finalize_quote", finalize_quote)

# Set entry point
graph.set_entry_point("welcome_node")

# Add linear edges
graph.add_edge("welcome_node", "prepare_input_instruction")
graph.add_edge("prepare_input_instruction", "collect_input")
graph.add_edge("collect_input", "generate_quote")
graph.add_edge("generate_quote", "format_quote_for_customer")
graph.add_edge("format_quote_for_customer", "prepare_approval_request")
graph.add_edge("prepare_approval_request", "review_quote")

# Conditional edge from review_quote based on user_action
graph.add_conditional_edges(
    "review_quote",
    route_decision,
    {
        "approve": "finalize_quote",
        "edit": "prepare_input_instruction"  # Loop back to prepare_input_instruction for edit changes
    }
)

# Final edge
graph.add_edge("finalize_quote", END)

# Compile graph without checkpointer (uses default local .langgraph_api storage)
graph = graph.compile()

