// Only the authorized ontology projects versioned links. Drop legacy citation metadata too.
export function pointForClient({
  ownerId: _internalOwner, proofRefs: _proofRefs, evidence: _evidence,
  evidenceList: _evidenceList, sourceIds: _sourceIds, ...point
}) {
  return point;
}
