import { GoogleGenAI, Type } from '@google/genai';

const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('AI service configuration is missing. Please verify GEMINI_API_KEY in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const COMPANY_CONTEXT = `
Company: Polo Energy AI Consulting Group
Headquarters: 3455 Peachtree Road Northeast, Atlanta, Georgia 30326, United States
Tagline: Intelligence. Innovation. Transformation.
Brand Promise: We Don't Just Introduce Businesses to AI. We Engineer Their AI-Powered Future.
Core Services:
1. AI Strategy and Consulting
2. AI Agent Development (single-agent & multi-agent systems)
3. Business Process Automation
4. Custom AI Software Development
5. AI Chatbots and Virtual Assistants
6. AI Business Intelligence
7. AI Website Development
8. AI Integration (CRM, ERP, accounting, HR, cloud)
9. Enterprise AI Solutions
10. AI Training and Education
11. AI Security and Governance
12. Ongoing AI Management
Strict Guardrails:
- NEVER invent a business email, phone number, client testimonial, award, certification, or guaranteed ROI savings.
- NEVER independently authorize payments, sign agreements, make binding promises, or invent final pricing (all pricing packages are configurable and finalized via consultation).
- Clearly distinguish automated preliminary guidance from formal human consulting.
- Direct visitors toward the AI Innovation Center, AI Readiness Assessment, Build Your Own AI Solution form, or Schedule a Consultation when relevant.
`;

export async function runWebsiteConcierge(messages: Array<{ role: 'user' | 'model'; text: string }>) {
  const ai = getAiClient();
  const formattedContents = messages.map((m) => ({
    role: m.role,
    parts: [{ text: m.text }],
  }));

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: formattedContents,
    config: {
      systemInstruction: `You are the Polo Energy AI Website Concierge. Help visitors understand Polo Energy AI Consulting Group's services, industries, configurable consulting packages, and Innovation Center tools. Keep responses executive, clear, concise (under 180 words unless detailed breakdown requested), and grounded strictly in company facts.\n${COMPANY_CONTEXT}`,
    },
  });

  return response.text || 'I am unable to generate a response right now. Please try again or schedule a consultation with our team.';
}

export async function runOpportunityScanner(input: { industry: string; challenge: string; companySize?: string }) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Industry: ${input.industry}\nCompany Size: ${input.companySize || 'Not specified'}\nBusiness Challenge: ${input.challenge}\n\nProduce a structured preliminary AI opportunity analysis.`,
    config: {
      systemInstruction: `You are a Principal AI Architect at Polo Energy AI Consulting Group. Provide practical, conservative, executive-grade preliminary AI opportunity guidance without fabricating guaranteed savings or fake certifications.\n${COMPANY_CONTEXT}`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING },
          summary: { type: Type.STRING },
          recommendedServices: { type: Type.ARRAY, items: { type: Type.STRING } },
          potentialSolutions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                mechanism: { type: Type.STRING },
                expectedOperationalBenefit: { type: Type.STRING },
              },
            },
          },
          implementationConsiderations: { type: Type.ARRAY, items: { type: Type.STRING } },
          recommendedNextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
          disclaimer: { type: Type.STRING },
        },
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  return JSON.parse(raw);
}

export async function runTransformationBlueprint(input: {
  companyName: string;
  industry: string;
  businessSize: string;
  currentTechnology: string;
  operationalChallenges: string;
  existingAutomation: string;
  aiExperience: string;
  desiredOutcomes: string;
  budgetRange: string;
}) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Generate a structured preliminary Polo Energy AI Business Transformation Blueprint and transparent Enterprise AI Readiness Score (0-100 across 4 criteria of 25 points each) for:
Company: ${input.companyName}
Industry: ${input.industry}
Size: ${input.businessSize}
Current Technology: ${input.currentTechnology}
Challenges: ${input.operationalChallenges}
Existing Automation: ${input.existingAutomation}
AI Experience: ${input.aiExperience}
Desired Outcomes: ${input.desiredOutcomes}
Budget Range: ${input.budgetRange}`,
    config: {
      systemInstruction: `You are the Chief AI Architect at Polo Energy AI Consulting Group. Generate a transparent, realistic preliminary assessment. Explicitly note in the disclaimer that this is automated preliminary guidance and not a formal consulting audit.\n${COMPANY_CONTEXT}`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          readinessScore: { type: Type.INTEGER },
          scoringBreakdown: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                criterion: { type: Type.STRING },
                score: { type: Type.INTEGER },
                maxScore: { type: Type.INTEGER },
                rationale: { type: Type.STRING },
              },
            },
          },
          executiveSummary: { type: Type.STRING },
          priorityOpportunities: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                impact: { type: Type.STRING },
                timeline: { type: Type.STRING },
                description: { type: Type.STRING },
              },
            },
          },
          recommendedServices: { type: Type.ARRAY, items: { type: Type.STRING } },
          architectureConsiderations: { type: Type.ARRAY, items: { type: Type.STRING } },
          nextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
          disclaimer: { type: Type.STRING },
        },
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  return JSON.parse(raw);
}

export async function runAgentDemo(input: { agentName: string; agentRole: string; scenario: string }) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Agent: ${input.agentName} (${input.agentRole})\nBusiness Scenario: ${input.scenario}\n\nProduce a realistic demonstration of how this specialized Polo Energy agent analyzes the scenario, prepares structured outputs, and enforces human approval checkpoints.`,
    config: {
      systemInstruction: `You are demonstrating a specialized enterprise AI agent inside the Polo Energy AI Innovation Center. Clearly show structured reasoning steps, tool/data actions, human-approval checkpoints, and final structured output. Do not claim real external system mutations occurred during this sandbox demonstration.\n${COMPANY_CONTEXT}`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          workflowSteps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                step: { type: Type.STRING },
                action: { type: Type.STRING },
                output: { type: Type.STRING },
              },
            },
          },
          structuredDeliverable: { type: Type.STRING },
          humanApprovalGate: { type: Type.STRING },
        },
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim());
}

export async function runDocumentIntelligence(input: { documentTitle: string; documentText: string; query?: string }) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Document Title: ${input.documentTitle}\nUser Retrieval Question: ${input.query || 'Provide executive summary, key obligations, and operational action items.'}\n\nDocument Content:\n${input.documentText.slice(0, 12000)}`,
    config: {
      systemInstruction: `You are the Polo Energy AI Document Intelligence demonstration engine. Classify the document, extract structured fields strictly grounded in the text, summarize it concisely, answer the retrieval question accurately, and generate an executive report brief. Never fabricate data not present in the source text.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          classification: { type: Type.STRING },
          confidenceNote: { type: Type.STRING },
          executiveSummary: { type: Type.STRING },
          extractedFields: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                field: { type: Type.STRING },
                value: { type: Type.STRING },
              },
            },
          },
          retrievalAnswer: { type: Type.STRING },
          actionReport: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim());
}

export async function runLeadQualification(lead: {
  fullName: string;
  companyName: string;
  industry: string;
  serviceOfInterest: string;
  budgetRange: string;
  description: string;
}) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Qualify this incoming business inquiry for staff review:\nName: ${lead.fullName}\nCompany: ${lead.companyName}\nIndustry: ${lead.industry}\nService Interest: ${lead.serviceOfInterest}\nBudget: ${lead.budgetRange}\nDetails: ${lead.description}`,
    config: {
      systemInstruction: `You are the Polo Energy AI Lead Qualification Assistant for internal consulting staff. Categorize the lead objectively. Note that staff must review all AI recommendations.\n${COMPANY_CONTEXT}`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          serviceCategory: { type: Type.STRING },
          complexity: { type: Type.STRING },
          urgency: { type: Type.STRING },
          potentialFit: { type: Type.STRING },
          summary: { type: Type.STRING },
          recommendedNextAction: { type: Type.STRING },
        },
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim());
}

export async function runProposalDraft(input: {
  clientName: string;
  companyName: string;
  selectedServices: string[];
  scope: string;
  deliverables: string;
  estimatedTimeline: string;
  pricingNotes: string;
}) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Draft a structured executive consulting proposal (clearly marked DRAFT — REQUIRES HUMAN STAFF REVIEW BEFORE ISSUANCE) for:
Client: ${input.clientName}
Company: ${input.companyName}
Selected Services: ${input.selectedServices.join(', ')}
Scope & Requirements: ${input.scope}
Deliverables: ${input.deliverables}
Estimated Timeline: ${input.estimatedTimeline}
Pricing Inputs: ${input.pricingNotes || 'Pending approved commercial pricing'}`,
    config: {
      systemInstruction: `You are the Polo Energy AI Proposal Assistant for authorized consulting staff. Draft a clear, professional Statement of Work proposal outline with sections: Executive Overview, Business Objectives, Proposed Scope & Architecture, Deliverables & Milestones, Governance & Security Safeguards, Commercial Structure (mark unapproved pricing as configurable), and Standard Terms Placeholder for Legal Review.\n${COMPANY_CONTEXT}`,
    },
  });

  return response.text || '';
}

export async function runInternalExecutiveAssistant(input: {
  mode: 'knowledge' | 'reporting';
  prompt: string;
  contextSnapshot: string;
  userRole: string;
}) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Staff Role: ${input.userRole}\nMode: ${input.mode}\nLive Approved Database Context:\n${input.contextSnapshot}\n\nRequest: ${input.prompt}`,
    config: {
      systemInstruction: `You are the internal Polo Energy AI Knowledge & Reporting Assistant for authorized staff (${input.userRole}). Answer strictly using the provided approved company context and live database metrics. Do not invent metrics, and remind staff that critical record changes require authorized human action.\n${COMPANY_CONTEXT}`,
    },
  });

  return response.text || 'Unable to generate executive summary.';
}
