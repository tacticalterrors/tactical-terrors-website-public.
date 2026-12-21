const { createClient } = window.supabase;
const SUPABASE_URL = "https://eqihrvghatrqtgtfldeu.supabase.co";
const SUPABASE_KEY = "sb_publishable_6ba-701nOpTNzZWnU81i8g_RdmH7x_A";
const db = createClient(SUPABASE_URL, SUPABASE_KEY);
const MW4_MAPS = ["Coal","Lotus","Munition","Reactor U92","Rooftops","Silkworm"];
const MW4_MAP_IMAGES = {"Cachette":"https://www.callofduty.com/content/dam/atvi/callofduty/cod-touchui/guides/games/mw4/tac-map/cachette/MW4-CACHETTE-001.webp","Coal":"https://www.callofduty.com/content/dam/atvi/callofduty/cod-touchui/guides/games/mw4/tac-map/coal/MW4-COAL-001.webp","Lithium":"https://www.callofduty.com/content/dam/atvi/callofduty/cod-touchui/guides/games/mw4/tac-map/lithium/MW4-LITHIUM-001.webp","Lotus":"https://www.callofduty.com/content/dam/atvi/callofduty/cod-touchui/guides/games/mw4/tac-map/lotus/MW4-LOTUS-001.webp","Mumbai":"https://www.callofduty.com/content/dam/atvi/callofduty/cod-touchui/guides/games/mw4/tac-map/mumbai/MW4-MUMBAI-001.webp","Munition":"https://www.callofduty.com/content/dam/atvi/callofduty/cod-touchui/guides/games/mw4/tac-map/munition/MW4-MUNITION-001.webp","Nautical":"https://www.callofduty.com/content/dam/atvi/callofduty/cod-touchui/guides/games/mw4/tac-map/nautical/MW4-NAUTICAL-001.webp","Reactor U92":"https://www.callofduty.com/content/dam/atvi/callofduty/cod-touchui/guides/games/mw4/tac-map/reactor-u92/MW4-REACTOR-U92-001.webp","Rooftops":"https://www.callofduty.com/content/dam/atvi/callofduty/cod-touchui/guides/games/mw4/tac-map/rooftops/MW4-ROOFTOPS-001.webp","Sentry":"https://www.callofduty.com/content/dam/atvi/callofduty/cod-touchui/guides/games/mw4/tac-map/sentry/MW4-SENTRY-001.webp","Silkworm":"https://www.callofduty.com/content/dam/atvi/callofduty/cod-touchui/guides/games/mw4/tac-map/silkworm/MW4-SILKWORM-001.webp","Transit 213":"https://www.callofduty.com/content/dam/atvi/callofduty/cod-touchui/guides/games/mw4/tac-map/transit-213/MW4-TRANSIT-213-001.webp","Backstab":"https://www.callofduty.com/content/dam/atvi/callofduty/cod-touchui/blog/body/mw4/s1-mp-dmz-announcement/MW4-SEASON-1-ANNOUNCEMENT-003.webp","Canyon":"https://www.callofduty.com/content/dam/atvi/callofduty/cod-touchui/blog/body/mw4/s1-mp-dmz-announcement/MW4-SEASON-1-ANNOUNCEMENT-005.webp","Shoot House":"https://www.callofduty.com/content/dam/atvi/callofduty/cod-touchui/blog/body/mw4/s1-mp-dmz-announcement/MW4-SEASON-1-ANNOUNCEMENT-007.webp"};
const $ = (id) => document.getElementById(id);
let user = null, isAdmin = false, myTeam = null, hasPlayerProfile = false, activeLeague = "EU";

function notice(message, error=false) {
  const el = $("notice"); el.textContent = message; el.className = error ? "notice error" : "notice";
  el.hidden = false; window.setTimeout(() => el.hidden = true, 5500);
}
function esc(v="") { return String(v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function regionFlag(region) { return region==="EU" ? '<span class="region-flag" aria-label="European Union">🇪🇺</span>' : region==="NA" ? '<span class="region-flag" aria-label="North America">🇺🇸 🇨🇦</span>' : ""; }
function show(id) { document.querySelectorAll(".panel").forEach(p => p.hidden = p.id !== id); $("accountArea").hidden = id !== "teamsPanel" || !user; $("profileSetup").hidden = id !== "profilePanel" || !!document.getElementById("editGamertag").value; if(id === "teamRegisterPanel"){const canRegister=!!user && hasPlayerProfile && !myTeam;$("teamForm").hidden=!canRegister;$("teamRegisterAccessNotice").hidden=canRegister;$("teamRegisterAccessNotice").textContent=!user?"You must sign in to your player account before you can register a team.":!hasPlayerProfile?"Please complete your player profile before registering a team.": "Your account is already linked to a team."; } document.querySelectorAll("[data-panel]").forEach(b => b.classList.toggle("active", b.dataset.panel === id)); }
async function refreshSession() {
  const { data } = await db.auth.getSession(); user = data.session?.user ?? null;
  hasPlayerProfile = false; $("accountArea").hidden = true; $("challengesNav").hidden = !user; $("matchesNav").hidden = !user; $("enterResultNav").hidden = !user;
  $("accountLabel").textContent = user?.email || ""; $("logoutBtn").hidden = !user;
  if (user) {
    const { data: p } = await db.from("profiles").select("*").eq("id",user.id).maybeSingle();
    if (!p) { $("profileSetup").hidden = false; }
    else { hasPlayerProfile = true; $("profileSetup").hidden = true; $("profileNav").hidden = false; $("editGamertag").value=p.gamertag||""; $("editActivisionId").value=p.activision_id||""; $("editPlatform").value=p.platform||"Xbox"; $("editUsername").value=p.username||""; await loadMyTeam(); }
    const { data: admin } = await db.rpc("current_user_is_admin");
    isAdmin = !!admin; $("adminNav").hidden = !isAdmin;
  } else { isAdmin = false; myTeam = null; $("adminNav").hidden = true; $("profileNav").hidden = true; }
  $("ladderEuBtn").classList.toggle("ghost",activeLeague!=="EU"); $("ladderNaBtn").classList.toggle("ghost",activeLeague!=="NA");
  await Promise.all([loadLadder(),loadTeams(),loadChallenges(),loadMatches()]);
}
async function loadMyTeam() {
  const { data: captainTeam } = await db.from("teams").select("id").eq("captain_id",user.id).maybeSingle();
  let teamId = captainTeam?.id || null;
  if (!teamId) {
    const { data: member } = await db.from("team_members").select("team_id").eq("user_id",user.id).maybeSingle();
    teamId = member?.team_id || null;
  }
  if (teamId) {
    const { data } = await db.from("teams").select("*,team_members(user_id,role,profiles(gamertag,platform))").eq("id",teamId).maybeSingle();
    myTeam = data || null;
  } else myTeam = null;
  $("myTeamLabel").textContent = myTeam ? myTeam.name + " · " + (myTeam.region || "Region not set") + " · " + (myTeam.status || "") : "Not in a team";
  $("teamForm").hidden = !user || !hasPlayerProfile || !!myTeam;
  $("teamRosterArea").hidden = !myTeam;
  if (myTeam) {
    const captain = myTeam.captain_id === user.id;
    $("teamRegionForm").hidden = !captain || !!myTeam.region;
    $("teamLogoForm").hidden = !captain;
    $("editTeamRegion").value = myTeam.region || "";
    $("teamRoster").innerHTML = (myTeam.team_members||[]).slice().sort((a,b)=>Number(b.user_id===myTeam.captain_id)-Number(a.user_id===myTeam.captain_id)).map(m => {
      const profile=m.profiles||{};
      const isCaptain=m.user_id===myTeam.captain_id;
      return `<span class="${isCaptain?"captain-roster-member":""}">${esc(profile.gamertag||"Player")}${isCaptain?" (Captain)":""} <i>${esc(profile.platform||"")}</i> · ${esc(m.role)} ${captain && m.role==="player" ? `<button class="small ghost" data-remove-player="${m.user_id}">Remove</button>` : ""}</span>`;
    }).join("") || '<span>Captain roster entry is being prepared.</span>';
    $("addPlayerForm").hidden = !captain || (myTeam.team_members||[]).length>=8;
    document.querySelectorAll("[data-remove-player]").forEach(b=>b.onclick=async()=>{
      if(!confirm("Remove this player from your team?")) return;
      const {error}=await db.rpc("remove_team_member",{p_user_id:b.dataset.removePlayer});
      if(error) notice(error.message,true); else {notice("Player removed from your squad."); await loadMyTeam(); await loadTeams();}
    });
  }
}
async function loadLadder() {
  const { data, error } = await db.from("teams").select("id,name,tag,logo_url,region,ladder_position,previous_ladder_position,status,cooldown_until").eq("status","approved").eq("region",activeLeague).not("ladder_position","is",null).order("ladder_position");
  if (error) return;
  const { data: matches, error: matchError } = await db.from("matches").select("winner_team_id,challenges(challenger_team_id,challenged_team_id)").eq("status","confirmed");
  if (matchError) return notice("Could not load team records: "+matchError.message,true);
  const records = {};
  (data||[]).forEach(t=>records[t.id]={wins:0,losses:0});
  (matches||[]).forEach(m=>{
    const c=m.challenges||{};
    [c.challenger_team_id,c.challenged_team_id].forEach(teamId=>{
      if(!records[teamId]) records[teamId]={wins:0,losses:0};
      if(m.winner_team_id===teamId) records[teamId].wins++;
      else if(m.winner_team_id) records[teamId].losses++;
    });
  });
  const isCaptain=!!(user && myTeam && myTeam.captain_id===user.id && myTeam.status==="approved" && myTeam.ladder_position && myTeam.region===activeLeague);
  const ownCooling=isCaptain && myTeam.cooldown_until && new Date(myTeam.cooldown_until)>new Date();
  $("ladderRows").innerHTML = (data||[]).map(t => {
    const r=records[t.id]||{wins:0,losses:0};
    const previous=t.previous_ladder_position;
    const movement=previous==null||previous===t.ladder_position?"—":previous>t.ladder_position?"↑ "+(previous-t.ladder_position):"↓ "+(t.ladder_position-previous);
    const movementClass=movement.startsWith("↑")?"move-up":movement.startsWith("↓")?"move-down":"move-same";
    const cooling=t.cooldown_until && new Date(t.cooldown_until)>new Date();
    const cooldown=cooling ? "24h cooldown" : "Ready";
    const placesAbove=isCaptain ? myTeam.ladder_position-t.ladder_position : 0;
    const eligible=isCaptain && !ownCooling && !cooling && t.id!==myTeam.id && placesAbove>=1 && placesAbove<=3;
    const challengeCell=eligible ? `<button class="small" data-challenge="${t.id}">Challenge</button>` : "";
    return `<tr><td><strong>#${t.ladder_position}</strong></td><td><div class="ladder-team">${t.logo_url ? `<img class="team-logo" src="${esc(t.logo_url)}" alt="${esc(t.name)} logo" loading="lazy">` : ""}<div class="ladder-team-copy"><strong>${esc(t.name)}</strong><small>${regionFlag(t.region)} ${esc(t.tag)} · ${esc(t.region||"Region not set")}</small></div></div></td><td class="record-win">${r.wins}</td><td class="record-loss">${r.losses}</td><td class="${movementClass}">${movement}</td><td>${cooldown}</td><td>${challengeCell}</td></tr>`;
  }).join("") || `<tr><td colspan="7">No approved teams in the ${activeLeague==="EU"?"EU":"North American"} league yet.</td></tr>`;
  document.querySelectorAll("[data-challenge]").forEach(b => b.onclick = () => createChallenge(b.dataset.challenge));
}
async function loadTeams() {
  const { data, error } = await db.from("teams").select("id,name,tag,logo_url,region,status,ladder_position,captain_id,team_members(user_id,profiles(gamertag,platform))").order("created_at",{ascending:false});
  if (error) { notice("Could not load teams: "+error.message,true); return; }
  const { data: matches, error: matchError } = await db.from("matches").select("winner_team_id,challenges(challenger_team_id,challenged_team_id)").eq("status","confirmed");
  if (matchError) { notice("Could not load team records: "+matchError.message,true); return; }
  const records = {};
  (data||[]).forEach(t => records[t.id] = {wins:0,losses:0});
  (matches||[]).forEach(m => {
    const c = m.challenges || {};
    [c.challenger_team_id,c.challenged_team_id].forEach(teamId => {
      if (!records[teamId]) records[teamId] = {wins:0,losses:0};
      if (m.winner_team_id === teamId) records[teamId].wins++;
      else if (m.winner_team_id) records[teamId].losses++;
    });
  });
  const cards = $("teamCards");
  cards.hidden = false;
  $("teamDetail").hidden = true;
  cards.innerHTML = (data||[]).map(t => {
    const r = records[t.id] || {wins:0,losses:0};
    const roster = (t.team_members||[]).slice().sort((a,b)=>Number(b.user_id===t.captain_id)-Number(a.user_id===t.captain_id)).map(m => `<span class="${m.user_id===t.captain_id?"captain-roster-member":""}">${esc(m.profiles?.gamertag||"Player")}${m.user_id===t.captain_id?" (Captain)":""} <i>${esc(m.profiles?.platform||"")}</i></span>`).join("");
    return `<button type="button" class="team-card team-select" data-team-id="${t.id}" style="display:block;width:100%;text-align:left;color:inherit;cursor:pointer"><div class="team-head"><div class="ladder-team">${t.logo_url ? `<img class="team-logo" src="${esc(t.logo_url)}" alt="${esc(t.name)} logo" loading="lazy">` : ""}<b>${esc(t.name)}</b></div><span class="pill">${esc(t.status)}</span></div><p class="muted">${regionFlag(t.region)} ${esc(t.tag)} · ${esc(t.region||"Region not set")} · ${t.ladder_position ? "#"+t.ladder_position : "Awaiting position"}</p><div class="roster">${roster}</div><p class="muted">Record: <strong class="record-win">${r.wins} wins</strong> · <strong class="record-loss">${r.losses} losses</strong></p><small class="muted">Select to view team profile →</small></button>`;
  }).join("") || '<p class="muted">No teams registered yet.</p>';
  document.querySelectorAll("[data-team-id]").forEach(b => b.onclick = () => {
    const t = (data||[]).find(team => team.id === b.dataset.teamId);
    if (!t) return;
    const r = records[t.id] || {wins:0,losses:0};
    const roster = (t.team_members||[]).slice().sort((a,b)=>Number(b.user_id===t.captain_id)-Number(a.user_id===t.captain_id)).map(m => `<span class="${m.user_id===t.captain_id?"captain-roster-member":""}">${esc(m.profiles?.gamertag||"Player")}${m.user_id===t.captain_id?" (Captain)":""} <i>${esc(m.profiles?.platform||"")}</i></span>`).join("") || '<span>No roster members listed.</span>';
    $("teamDetailContent").innerHTML = `<div class="team-head"><div class="ladder-team">${t.logo_url ? `<img class="team-profile-logo" src="${esc(t.logo_url)}" alt="${esc(t.name)} logo">` : ""}<h2>${esc(t.name)}</h2></div><span class="pill">${esc(t.status)}</span></div><p class="muted">${regionFlag(t.region)} ${esc(t.tag)} · ${esc(t.region||"Region not set")} · ${t.ladder_position ? "Ladder position #"+t.ladder_position : "Awaiting ladder position"}</p><div class="grid"><div class="hero-card"><strong>${r.wins}</strong><p>Wins</p></div><div class="hero-card"><strong>${r.losses}</strong><p>Losses</p></div></div><h3>Team roster</h3><div class="roster">${roster}</div>`;
    cards.hidden = true;
    $("teamDetail").hidden = false;
  });
}
$("teamDetailBack").onclick = () => { $("teamDetail").hidden = true; $("teamCards").hidden = false; };
async function loadChallenges() {
  if (!user) { $("challengeList").innerHTML = '<p class="muted">Sign in to view your challenges.</p>'; return; }
  const { data } = await db.from("challenges").select("*,challenger:teams!challenges_challenger_team_id_fkey(name,tag,ladder_position,captain_id),challenged:teams!challenges_challenged_team_id_fkey(name,tag,ladder_position,captain_id)").order("proposed_at",{ascending:false});
  $("challengeList").innerHTML = (data||[]).map(c => {
    const incoming = c.challenged?.captain_id === user.id && c.status === "pending";
    const mapName=c.selected_map||"Not selected", mapImage=MW4_MAP_IMAGES[mapName];
    return `<article class="item"><b>${esc(c.challenger?.name)} (#${c.challenger?.ladder_position}) → ${esc(c.challenged?.name)} (#${c.challenged?.ladder_position})</b><div class="challenge-map">${mapImage ? `<img src="${mapImage}" alt="${esc(mapName)} map">` : ""}<div><span class="muted">Map selected by challenger</span><strong>${esc(mapName)}</strong></div></div><p class="muted">Challenge status: ${esc(c.status)}</p>${incoming ? `<button data-accept="${c.id}">Accept</button> <button class="ghost" data-decline="${c.id}">Decline</button>` : ""}</article>`;
  }).join("") || '<p class="muted">No challenges yet.</p>';
  document.querySelectorAll("[data-accept]").forEach(b=>b.onclick=()=>respond(b.dataset.accept,true));
  document.querySelectorAll("[data-decline]").forEach(b=>b.onclick=()=>respond(b.dataset.decline,false));
}
async function loadMatches() {
  if (!user) {
    $("matchList").innerHTML = '<p class="muted">Sign in to view matches.</p>';
    $("resultMatch").innerHTML = '<option value="">Sign in to enter a result</option>';
    return;
  }
  const { data, error } = await db.from("matches").select("*,challenges(selected_map,challenger:teams!challenges_challenger_team_id_fkey(id,name,captain_id),challenged:teams!challenges_challenged_team_id_fkey(id,name,captain_id))").order("created_at",{ascending:false});
  if (error) { notice("Could not load matches: "+error.message,true); return; }
  const myMatches = (data||[]).filter(m => {
    const c=m.challenges||{};
    return c.challenger?.captain_id===user.id || c.challenged?.captain_id===user.id;
  });
  const pendingResults = myMatches.filter(m => m.status==="awaiting_result");
  $("resultMatch").innerHTML = '<option value="">Choose a match awaiting a result</option>' + pendingResults.map(m => {
    const c=m.challenges||{};
    return `<option value="${m.id}" data-a="${c.challenger?.id||""}" data-b="${c.challenged?.id||""}" data-aname="${esc(c.challenger?.name||"Challenger")}" data-bname="${esc(c.challenged?.name||"Challenged")}">${esc(c.challenger?.name)} vs ${esc(c.challenged?.name)} · ${esc(c.selected_map||"Map not recorded")}</option>`;
  }).join("");
  $("resultWinner").innerHTML = '<option value="">Select the winning team</option>';
  $("resultMatch").onchange = () => {
    const option=$("resultMatch").selectedOptions[0];
    if (!option || !option.value) { $("resultWinner").innerHTML='<option value="">Select the winning team</option>'; return; }
    $("resultWinner").innerHTML = `<option value="">Select the winning team</option><option value="${option.dataset.a}">${option.dataset.aname}</option><option value="${option.dataset.b}">${option.dataset.bname}</option>`;
  };
  $("matchList").innerHTML = myMatches.map(m => {
    const c=m.challenges||{};
    const otherConfirmed = c.challenger?.captain_id===user.id ? m.challenged_confirmed : m.challenger_confirmed;
    return `<article class="item"><b>${esc(c.challenger?.name)} vs ${esc(c.challenged?.name)}</b><p class="muted">${esc(m.status.replaceAll("_"," "))} · Map: <strong>${esc(c.selected_map||"Not recorded")}</strong></p>${m.evidence_path ? '<span class="muted">Screenshot evidence submitted</span>' : ""}${m.status==="awaiting_result" ? '<span class="muted">Waiting for a captain to submit the result.</span>' : ""}${m.status==="awaiting_confirmation" && !otherConfirmed ? `<button data-confirm="${m.id}">Confirm result</button>` : ""}${m.status==="awaiting_confirmation" && otherConfirmed ? '<span class="muted">Your confirmation is recorded. Waiting for the other captain.</span>' : ""}${m.status!=="confirmed" ? `<button class="ghost" data-dispute="${m.id}">Raise dispute</button>` : '<span class="pill">Confirmed</span>'}</article>`;
  }).join("") || '<p class="muted">No matches yet.</p>';
  document.querySelectorAll("[data-confirm]").forEach(b=>b.onclick=()=>confirmResult(b.dataset.confirm));
  document.querySelectorAll("[data-dispute]").forEach(b=>b.onclick=()=>raiseDispute(b.dataset.dispute));
}

async function createChallenge(targetId) {
  if (!user || !myTeam) return notice("Sign in and join a team before challenging.",true);
  if (myTeam.id===targetId) return notice("You cannot challenge your own team.",true);
  if (!myTeam.region || myTeam.region!==activeLeague) return notice("Your team can only challenge within its assigned league.",true);
  const {data: targetTeam, error: targetError}=await db.from("teams").select("region").eq("id",targetId).maybeSingle();
  if (targetError || !targetTeam || targetTeam.region!==myTeam.region) return notice("You can only challenge teams in your own league.",true);
  const selectedMap = $("challengeMap")?.value;
  if (!MW4_MAPS.includes(selectedMap)) return notice("Choose a MW4 map before sending the challenge.",true);
  const { error } = await db.from("challenges").insert({challenger_team_id:myTeam.id,challenged_team_id:targetId,created_by:user.id,selected_map:selectedMap});
  if (error) notice(error.message,true); else { notice("Challenge sent to the opposing captain."); await loadChallenges(); }
}
async function respond(id,accept) {
  const { error } = await db.rpc("respond_to_challenge",{p_challenge_id:id,p_accept:accept});
  if (error) notice(error.message,true); else { notice(accept?"Challenge accepted. Match created.":"Challenge declined."); await refreshSession(); }
}
async function submitResult(id,winner,file) {
  const path = `${user.id}/${id}-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;
  const up = await db.storage.from("match-evidence").upload(path,file,{contentType:file.type,upsert:false});
  if (up.error) return notice(up.error.message,true);
  const { error } = await db.rpc("submit_match_result",{p_match_id:id,p_winner_team_id:winner,p_evidence_path:path});
  if (error) notice(error.message,true);
  else { notice("Result submitted for the other captain to confirm."); $("enterResultForm").reset(); await loadMatches(); show("matchesPanel"); }
}
async function raiseDispute(matchId) {
  const reason = prompt("Briefly explain the match dispute:");
  if (!reason || !reason.trim()) return;
  const { error } = await db.from("disputes").insert({match_id:matchId,raised_by:user.id,reason:reason.trim()});
  if (error) notice(error.message,true); else notice("Dispute sent to the TTR admin team.");
}
async function confirmResult(id) {
  const { error } = await db.rpc("confirm_match_result",{p_match_id:id});
  if (error) notice(error.message,true); else { notice("Confirmation recorded. Ladder updates when both captains confirm."); await refreshSession(); }
}

$("enterResultForm").onsubmit=async e=>{
  e.preventDefault();
  const matchOption=$("resultMatch").selectedOptions[0];
  const winner=$("resultWinner").value;
  const file=$("evidenceFile").files[0];
  if(!matchOption?.value) return notice("Choose a match first.",true);
  if(!winner) return notice("Choose the winning team.",true);
  if(!file) return notice("Upload the match screenshot evidence.",true);
  await submitResult(matchOption.value,winner,file);
};
$("loginForm").onsubmit=async e=>{
  e.preventDefault();
  const button=$("loginForm").querySelector('button[type="submit"]');
  button.disabled=true;
  button.textContent="Signing in…";
  try {
    const credentials={email:$("email").value.trim(),password:$("password").value};
    const result=await db.auth.signInWithPassword(credentials);
    if(result.error){notice(result.error.message,true);return;}
    user=result.data.user;
    show("ladderPanel");
    notice("Signed in.");
    try { await refreshSession(); }
    catch(refreshError) { console.error("Post-login refresh failed:",refreshError); notice("Signed in, but some team information could not load. Please refresh the page.",true); }
    show("ladderPanel");
  } catch(loginError) {
    console.error("Sign-in failed:",loginError);
    notice("Sign-in could not complete: "+(loginError.message||"Please try again."),true);
  } finally {
    button.disabled=false;
    button.textContent="Sign in";
  }
};
$("signupForm").onsubmit=async e=>{e.preventDefault();const credentials={email:$("signupEmail").value.trim(),password:$("signupPassword").value};const result=await db.auth.signUp(credentials);if(result.error)notice(result.error.message,true);else{notice("Registration started. Check your email if confirmation is enabled.");$("signupForm").reset();}};
$("logoutBtn").onclick=async()=>{await db.auth.signOut(); await refreshSession();};
$("forgotPasswordBtn").onclick=async()=>{const email=$("email").value.trim()||prompt("Enter the email address used for your TTR account:");if(!email)return;const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin});if(error)notice(error.message,true);else notice("Password reset email sent. Check your inbox and junk folder.");};
$("profileEditForm").onsubmit=async e=>{e.preventDefault();const {error}=await db.from("profiles").update({gamertag:$("editGamertag").value.trim(),activision_id:$("editActivisionId").value.trim(),platform:$("editPlatform").value,username:$("editUsername").value.trim()||null}).eq("id",user.id);if(error)notice(error.message,true);else{notice("Player profile updated.");await loadMyTeam();await loadTeams();}};
$("changePasswordForm").onsubmit=async e=>{e.preventDefault();const password=$("newPassword").value;if(password!==$("confirmPassword").value)return notice("The passwords do not match.",true);const {error}=await db.auth.updateUser({password});if(error)notice(error.message,true);else{$("changePasswordForm").reset();notice("Your password has been changed.");}};
$("passwordRecoveryForm").onsubmit=async e=>{e.preventDefault();const password=$("recoveryPassword").value;if(password!==$("recoveryPasswordConfirm").value)return notice("The passwords do not match.",true);const {error}=await db.auth.updateUser({password});if(error)notice(error.message,true);else{$("passwordRecoveryForm").reset();show("profilePanel");notice("Your password has been reset successfully.");}};
$("profileForm").onsubmit=async e=>{e.preventDefault(); const {error}=await db.from("profiles").upsert({id:user.id,gamertag:$("gamertag").value.trim(),activision_id:$("activisionId").value.trim(),platform:$("platform").value,username:$("username").value.trim()||null}); if(error) notice(error.message,true); else {notice("Player profile saved."); await refreshSession();}};
$("teamForm").onsubmit=async e=>{
  e.preventDefault();
  if(!user) return notice("Sign in before registering a team.",true);
  const file=$("teamLogo").files[0];
  const allowed=["image/png","image/jpeg","image/webp"];
  if(file && !allowed.includes(file.type)) return notice("Please choose a PNG, JPG or WEBP image.",true);
  if(file && file.size>2*1024*1024) return notice("Team logos must be 2 MB or smaller.",true);
  let logoUrl=null, logoPath=null;
  if(file){
    const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
    logoPath=user.id+"/"+Date.now()+"."+ext;
    const upload=await db.storage.from("team-logos").upload(logoPath,file,{contentType:file.type,upsert:false});
    if(upload.error) return notice("Could not upload team logo: "+upload.error.message,true);
    logoUrl=db.storage.from("team-logos").getPublicUrl(logoPath).data.publicUrl;
  }
  const {error}=await db.from("teams").insert({name:$("teamName").value.trim(),tag:$("teamTag").value.trim(),region:$("teamRegion").value,captain_id:user.id,logo_url:logoUrl});
  if(error){
    if(logoPath) await db.storage.from("team-logos").remove([logoPath]);
    notice(error.message,true);
  } else {
    notice("Team request sent for admin approval.");
    $("teamForm").reset();
    await refreshSession();
    show("teamsPanel");
  }
};
$("teamLogoForm").onsubmit=async e=>{
  e.preventDefault();
  if(!myTeam || myTeam.captain_id!==user.id) return notice("Only the team captain can change the team logo.",true);
  const file=$("teamLogoUpdate").files[0];
  if(!file) return notice("Choose an image first.",true);
  if(!["image/png","image/jpeg","image/webp"].includes(file.type)) return notice("Please choose a PNG, JPG or WEBP image.",true);
  if(file.size>2*1024*1024) return notice("Team logos must be 2 MB or smaller.",true);
  const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
  const path=user.id+"/"+Date.now()+"."+ext;
  const upload=await db.storage.from("team-logos").upload(path,file,{contentType:file.type,upsert:false});
  if(upload.error) return notice("Could not upload team logo: "+upload.error.message,true);
  const logoUrl=db.storage.from("team-logos").getPublicUrl(path).data.publicUrl;
  const {error}=await db.from("teams").update({logo_url:logoUrl}).eq("id",myTeam.id).eq("captain_id",user.id);
  if(error){await db.storage.from("team-logos").remove([path]);return notice("Could not save team logo: "+error.message,true);}
  $("teamLogoForm").reset();
  notice("Team logo updated.");
  await refreshSession();
  await loadTeams();
};
$("teamRegionForm").onsubmit=async e=>{e.preventDefault();if(!myTeam||myTeam.captain_id!==user.id||myTeam.region)return;const region=$("editTeamRegion").value;if(!["EU","NA"].includes(region))return notice("Choose the EU or North American league.",true);const {error}=await db.from("teams").update({region}).eq("id",myTeam.id);if(error)notice(error.message,true);else{notice("Your team has been assigned to the "+(region==="EU"?"EU":"North American")+" league.");await refreshSession();}};
$("addPlayerForm").onsubmit=async e=>{e.preventDefault(); const gamertag=$("playerGamertag").value.trim(); const {error}=await db.rpc("add_team_member",{p_gamertag:gamertag}); if(error) notice(error.message,true); else {$("addPlayerForm").reset();notice("Player added to your squad.");await loadMyTeam();await loadTeams();}};
$("adminRefresh").onclick=loadAdmin;
async function loadAdmin() {
 if(!isAdmin)return;
 document.querySelectorAll("[data-admin-tab]").forEach(tab=>tab.onclick=()=>{
  const selected=tab.dataset.adminTab;
  document.querySelectorAll("[data-admin-tab]").forEach(b=>b.classList.toggle("active",b===tab));
  $("adminTeamsTab").hidden=selected!=="teams";
  $("adminDisputesTab").hidden=selected!=="disputes";
 });

 const [{data:teams,error},{data:profiles, error:profileError}]=await Promise.all([
  db.from("teams").select("*,team_members(user_id,role,profiles(gamertag,platform))").order("created_at",{ascending:false}),
  db.from("profiles").select("id,gamertag,platform").order("gamertag")
 ]);
 if(error)return notice(error.message,true); if(profileError)return notice(profileError.message,true);
 $("adminTeams").innerHTML=(teams||[]).map(t=>{
  const members=t.team_members||[];
  const roster=members.slice().sort((a,b)=>Number(b.user_id===t.captain_id)-Number(a.user_id===t.captain_id)).map(m=>`<div class="admin-roster-row"><span>${esc(m.profiles?.gamertag||"Player")} · ${esc(m.profiles?.platform||"")}${m.user_id===t.captain_id?" (Captain)":""}</span><button type="button" class="small ghost" data-admin-remove="${t.id}" data-user-id="${m.user_id}" ${m.user_id===t.captain_id?"disabled title=\"Change captain first\"":""}>Remove</button></div>`).join("")||'<p class="muted">No roster members yet.</p>';
  const available=profiles.filter(p=>!members.some(m=>m.user_id===p.id));
  return `<article class="item admin-team-editor"><div class="team-head"><b>${esc(t.name)} · ${esc(t.status)}</b><span>${esc(t.tag||"")}</span></div>
  <div class="admin-controls">
   <label>Team name<input id="admin-name-${t.id}" value="${esc(t.name)}"></label>
   <label>Clan tag<input id="admin-tag-${t.id}" value="${esc(t.tag||"")}"></label>
   <label>Region<select id="league-${t.id}"><option value="EU" ${t.region==="EU"?"selected":""}>🇪🇺 EU — UK &amp; Europe</option><option value="NA" ${t.region==="NA"?"selected":""}>🇺🇸 🇨🇦 North America</option></select></label>
   <label>Status<select id="admin-status-${t.id}"><option value="pending" ${t.status==="pending"?"selected":""}>Pending</option><option value="approved" ${t.status==="approved"?"selected":""}>Approved</option><option value="rejected" ${t.status==="rejected"?"selected":""}>Rejected</option></select></label>
   <label>Ladder position<input type="number" min="1" id="pos-${t.id}" value="${t.ladder_position||""}" placeholder="Position"></label>
   <label>Team captain<select id="admin-captain-${t.id}">${profiles.map(p=>`<option value="${p.id}" ${p.id===t.captain_id?"selected":""}>${esc(p.gamertag||"Player")} · ${esc(p.platform||"")}</option>`).join("")}</select></label>
  </div>
  <button type="button" data-admin-save="${t.id}">Save team changes</button>
  <div class="admin-logo-row"><label>Change team logo <input type="file" id="admin-logo-${t.id}" accept="image/png,image/jpeg,image/webp"></label><button type="button" class="ghost" data-admin-logo="${t.id}">Upload logo</button></div>
  <h4>Team roster (${members.length}/8)</h4><div class="admin-roster">${roster}</div>
  <div class="admin-add-row"><select id="admin-add-${t.id}" ${members.length>=8||!available.length?"disabled":""}><option value="">Choose player to add</option>${available.map(p=>`<option value="${p.id}">${esc(p.gamertag||"Player")} · ${esc(p.platform||"")}</option>`).join("")}</select><button type="button" class="ghost" data-admin-add="${t.id}" ${members.length>=8||!available.length?"disabled":""}>Add player</button></div></article>`;
 }).join("")||'<p class="muted">No registered teams.</p>';
 document.querySelectorAll("[data-admin-save]").forEach(b=>b.onclick=async()=>{
  const id=b.dataset.adminSave, captainId=$("admin-captain-"+id).value, region=$("league-"+id).value, status=$("admin-status-"+id).value, pv=$("pos-"+id).value.trim(), pos=pv?Number(pv):null, team=teams.find(t=>t.id===id);
  if(!captainId)return notice("Choose a captain.",true);
  if(status==="approved"&&(!["EU","NA"].includes(region)||!Number.isInteger(pos)||pos<1))return notice("Approved teams need a league and valid ladder position.",true);
  if(pv&&(!Number.isInteger(pos)||pos<1))return notice("Enter a valid position or leave it blank.",true);
  const {error:e}=await db.from("teams").update({name:$("admin-name-"+id).value.trim(),tag:$("admin-tag-"+id).value.trim(),region,status,ladder_position:pos,captain_id:captainId}).eq("id",id);
  if(e)return notice(e.message,true);
  if(captainId!==team.captain_id){
   const members=team.team_members||[];
   if(!members.some(m=>m.user_id===captainId)){
    if(members.length>=8)return notice("Roster full. Remove a player before assigning a new captain.",true);
    const {error:addErr}=await db.from("team_members").insert({team_id:id,user_id:captainId,role:"captain"});
    if(addErr)return notice("Team saved, captain roster update failed: "+addErr.message,true);
   }else{
    const {error:removeNew}=await db.from("team_members").delete().eq("team_id",id).eq("user_id",captainId);
    if(removeNew)return notice(removeNew.message,true);
    const {error:addNew}=await db.from("team_members").insert({team_id:id,user_id:captainId,role:"captain"});
    if(addNew)return notice(addNew.message,true);
   }
   if(members.some(m=>m.user_id===team.captain_id)){
    const {error:removeOld}=await db.from("team_members").delete().eq("team_id",id).eq("user_id",team.captain_id);
    if(removeOld)return notice(removeOld.message,true);
    const {error:addOld}=await db.from("team_members").insert({team_id:id,user_id:team.captain_id,role:"player"});
    if(addOld)return notice(addOld.message,true);
   }
  }
  notice("Team details saved.");await refreshSession();await loadAdmin();
 });
 document.querySelectorAll("[data-admin-add]").forEach(b=>b.onclick=async()=>{
  const id=b.dataset.adminAdd,uid=$("admin-add-"+id).value,team=teams.find(t=>t.id===id);
  if(!uid)return notice("Choose a player to add.",true);
  if((team?.team_members||[]).length>=8)return notice("Teams can have a maximum of eight players.",true);
  const {error}=await db.from("team_members").insert({team_id:id,user_id:uid,role:"player"});
  if(error)notice(error.message,true);else{notice("Player added.");await loadAdmin();await refreshSession();}
 });
 document.querySelectorAll("[data-admin-remove]").forEach(b=>b.onclick=async()=>{
  if(!confirm("Remove this player from the team?"))return;
  const {error}=await db.from("team_members").delete().eq("team_id",b.dataset.adminRemove).eq("user_id",b.dataset.userId);
  if(error)notice(error.message,true);else{notice("Player removed.");await loadAdmin();await refreshSession();}
 });
 document.querySelectorAll("[data-admin-logo]").forEach(b=>b.onclick=async()=>{
  const id=b.dataset.adminLogo,file=$("admin-logo-"+id).files?.[0];
  if(!file)return notice("Choose a logo first.",true);
  if(file.size>2*1024*1024)return notice("Logo must be 2 MB or smaller.",true);
  if(!["image/png","image/jpeg","image/webp"].includes(file.type))return notice("Use PNG, JPEG or WEBP.",true);
  const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg",path=user.id+"/admin-"+id+"-"+Date.now()+"."+ext;
  const {error:upErr}=await db.storage.from("team-logos").upload(path,file,{contentType:file.type,upsert:false});
  if(upErr)return notice(upErr.message,true);
  const {data:pub}=db.storage.from("team-logos").getPublicUrl(path);
  const {error:saveErr}=await db.from("teams").update({logo_url:pub.publicUrl}).eq("id",id);
  if(saveErr){await db.storage.from("team-logos").remove([path]);return notice(saveErr.message,true);}
  notice("Team logo updated.");await loadAdmin();await refreshSession();
 });
 const {data:disputes,error:de}=await db.from("disputes").select("id,reason,status,admin_notes,matches(challenges(challenger:teams!challenges_challenger_team_id_fkey(name),challenged:teams!challenges_challenged_team_id_fkey(name)))").order("created_at",{ascending:false});
 if(de)notice(de.message,true);
 $("adminDisputes").innerHTML=(disputes||[]).map(d=>{const c=d.matches?.challenges||{};return "<article class=\"item\"><b>"+esc(c.challenger?.name||"Team")+" vs "+esc(c.challenged?.name||"Team")+" · "+esc(d.status)+"</b><p>"+esc(d.reason)+"</p>"+(d.admin_notes?"<p class=\"muted\">Admin note: "+esc(d.admin_notes)+"</p>":"")+(d.status==="open"?"<button data-resolve=\""+d.id+"\">Resolve dispute</button>":"")+"</article>";}).join("")||'<p class="muted">No disputes raised.</p>';
 document.querySelectorAll("[data-resolve]").forEach(b=>b.onclick=async()=>{const notes=prompt("Enter the admin decision / notes:");if(notes===null)return;const {error}=await db.from("disputes").update({status:"resolved",admin_notes:notes,resolved_at:new Date().toISOString()}).eq("id",b.dataset.resolve);if(error)notice(error.message,true);else{notice("Dispute marked as resolved.");await loadAdmin();}});
}
$("ladderEuBtn").onclick=()=>{activeLeague="EU";$("ladderEuBtn").classList.remove("ghost");$("ladderNaBtn").classList.add("ghost");loadLadder();};
$("ladderNaBtn").onclick=()=>{activeLeague="NA";$("ladderNaBtn").classList.remove("ghost");$("ladderEuBtn").classList.add("ghost");loadLadder();};
const menuToggle = $("menuToggle");
const siteMenu = $("siteMenu");
function closeSiteMenu() {
  siteMenu.classList.remove("menu-open");
  menuToggle.setAttribute("aria-expanded","false");
  menuToggle.setAttribute("aria-label","Open navigation menu");
}
menuToggle.onclick = (event) => {
  event.stopPropagation();
  const open = siteMenu.classList.toggle("menu-open");
  menuToggle.setAttribute("aria-expanded",String(open));
  menuToggle.setAttribute("aria-label",open?"Close navigation menu":"Open navigation menu");
};
document.querySelectorAll("[data-panel]").forEach(b=>b.onclick=()=>{show(b.dataset.panel);closeSiteMenu();if(b.dataset.panel==="adminPanel")loadAdmin();});
document.addEventListener("click",event=>{if(!siteMenu.contains(event.target)&&!menuToggle.contains(event.target))closeSiteMenu();});
document.addEventListener("keydown",event=>{if(event.key==="Escape")closeSiteMenu();});
db.auth.onAuthStateChange((event)=>{if(event==="PASSWORD_RECOVERY"){show("passwordRecoveryPanel");notice("Choose a new password for your account.");}setTimeout(refreshSession,0);});
$("adminNav").hidden=true;
show("landingPanel");
refreshSession();
