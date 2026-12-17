// Classify the last extractor error without exposing stderr or signed media URLs.
export function youtubeError(message) {
  const reason = message.split(/ERROR:\s*/i).at(-1);
  if (/Tunnel connection failed|Unable to connect to proxy/i.test(reason))
    return;
  if (
    /confirm you.re not a bot|confirm you are not a bot|automated queries/i.test(
      reason,
    )
  )
    return "YouTube requires a human verification check from this server. Try again later.";
  if (/private video|video is private/i.test(reason))
    return "This YouTube video is private. Choose a public video.";
  if (/confirm your age|age.restricted/i.test(reason))
    return "This YouTube video requires age verification.";
  if (/not available in your country|geo.restricted/i.test(reason))
    return "This video is unavailable in the server’s region.";
  if (/429|too many requests|rate.limit/i.test(reason))
    return "YouTube is limiting requests from this server. Try again later.";
  if (/sign in|members.only|login required/i.test(reason))
    return "YouTube requires sign-in to access this video.";
  if (/403|blocked|forbidden/i.test(reason))
    return "YouTube denied this server’s request. Try again later.";
  if (/video unavailable|video has been removed/i.test(reason))
    return "This video is unavailable on YouTube.";
}
