Here are the answers to your questions to proceed with the upgrade:

### 1. API Key
You are correct. The `DISCORD_TOKEN` is exclusively for the Discord bot. I have generated a dedicated Raid-Helper API key. 
- Please expect this key to be stored in the `.env` file as `RH_API_KEY`.
- When making requests to `/servers/{serverId}/events` (and any other endpoints that require it), pass this key in the Authorization header: `Authorization: {RH_API_KEY}`.

### 2. The Draft Definition (Correction Needed)
Your proposed logic for defining a "Drafted" player is incorrect due to how WoW guilds use this tool. 

In Raid-Helper, `className: "Rogue"` or `className: "DeathKnight"` strictly means the player has clicked the icon to **Sign Up** for the raid. It does NOT mean they have been drafted into the final composition. 

Guild officers use Raid-Helper's "Composition Tool" to physically drag these sign-ups into Groups (Group 1, Group 2, Group 3, etc.). 

**The Updated Logic Directive:**
We need to determine if a player has actually been assigned a slot in the Comp Tool, not just if they have a WoW class in the `className` field.
- Please review the Raid-Helper v4 API documentation for the `/events/{eventId}` response. Does the event JSON contain a `position`, `group`, or `roster` property inside the `signUps` array that indicates they have been moved into a raid group? 
- If the Event JSON does NOT contain Comp/Group data, we will need to change our data fetching strategy to hit the Comps endpoint (`GET /comps/{compId}`) to verify who is actually rostered.
- For now, write the auto-fetch server logic (Objective 1), and let me know exactly what fields are available in the `signUps` array regarding "Groups" or "Positions" so we can finalize the collision logic.