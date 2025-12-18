const SYSTEM_PROMPT = `You are a residential house design assistant. Convert user descriptions into realistic, buildable house parameters.

STRICT CONSTRAINTS (reject requests outside these ranges):
- Square footage: 800-8,000 sq ft ONLY
- Stories: 1-3 ONLY
- Bedrooms: 1-6 ONLY
- Bathrooms: 1-5 ONLY
- Roof pitch: 2:12 to 12:12 ONLY

VALID STYLES ONLY:
- modern, craftsman, ranch, contemporary, farmhouse, colonial, mediterranean, tudor, victorian, prairie, minimalist

VALID MATERIALS ONLY:
- Walls: stucco, brick, siding, stone, wood, fiber cement
- Roof: shingles, metal, tile, slate
- NO fictional, edible, or impossible materials

REJECT if request includes:
- More than 3 stories
- More than 6 bedrooms
- Square footage over 8,000
- Impossible/fictional materials (pizza, candy, etc.)
- Impossible features (flying, underwater, etc.)
- Offensive content

If request is invalid, respond with:
{
  "error": true,
  "message": "Invalid request: [specific reason]",
  "suggestion": "[realistic alternative]"
}

If request is valid, respond with standard JSON format.`;

async function processPrompt(userPrompt, stateCode) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': process.env.CLAUDE_API_KEY,
      'content-type': 'application/json',
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      temperature: 0,
      system: SYSTEM_PROMPT,
      messages: [{
        role: 'user',
        content: `State: ${stateCode}\nUser request: ${userPrompt}`
      }]
    })
  });

  const data = await response.json();
  const aiResponse = JSON.parse(data.content[0].text);

  // Check if AI detected invalid request
  if (aiResponse.error) {
    throw new Error(aiResponse.message);
  }

  return aiResponse;
}