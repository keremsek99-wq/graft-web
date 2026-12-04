/** Universal links: invite links open the GRAFT app when it is installed. */
export function GET() {
  return Response.json({
    applinks: {
      details: [{ appIDs: ["Y2QMC43SDB.com.keremsekerci.graft"], components: [{ "/": "/i/*", comment: "Patient invites" }] }],
    },
  });
}
