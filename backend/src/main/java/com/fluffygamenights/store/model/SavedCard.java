package com.fluffygamenights.store.model;

/** A payment token and its displayable summary. The token is never sent to the browser. */
public record SavedCard(String token, CardSummary summary) {}
