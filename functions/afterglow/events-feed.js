export async function onRequestGet() {
  const result = await fetch("https://wtm-whats-the-move-cloudflare.pages.dev/api/catalog", {headers:{accept:"application/json"}});
  if (!result.ok) return Response.json({events:[]},{status:503});
  const {events=[]} = await result.json();
  return Response.json({events},{headers:{"Cache-Control":"public, max-age=300"}});
}
