
"use client";

import "./hockey.css";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";

export default function Hockeypage() {
  const { data: session } = useSession();

  const [data, setData] = useState([]);
  const [err, setErr] = useState(false);
  const [timeFilter, setTimeFilter] = useState("");

  const getData = async () => {
    try {
      const res = await fetch("/api/posts", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to fetch posts");

      const json = await res.json();
      setData(json);
      setErr(false);
    } catch (error) {
      console.log("Fetch error:", error);
      setErr(true);
    }
  };

  useEffect(() => {
    getData();
  }, []);

  const handleDelete = async (id) => {
    if (session?.user?.role !== "admin") return;

    try {
      await fetch(`/api/posts/${id}`, { method: "DELETE" });
      getData();
    } catch (err) {
      console.log(err);
    }
  };

  // CHANGE: Display match time using startTime in the viewer's local timezone.
  const getLocalMatchTime = (startTime) => {
    if (!startTime) return "";

    const date = new Date(startTime);

    if (isNaN(date.getTime())) return "";

    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date);
  };

  // CHANGE: Get the local calendar date from the same startTime timestamp.
  const getLocalDateKey = (startTime) => {
    if (!startTime) return "";

    const date = new Date(startTime);

    if (isNaN(date.getTime())) return "";

    const parts = new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);

    const getPart = (type) =>
      parts.find((part) => part.type === type)?.value;

    return `${getPart("year")}-${getPart("month")}-${getPart("day")}`;
  };

  // CHANGE: LIVE status is calculated from startTime.
  const isLiveMatch = (startTime) => {
    if (!startTime) return false;

    const matchStart = new Date(startTime).getTime();

    if (isNaN(matchStart)) return false;

    const now = Date.now();
    const endTime = matchStart + 4 * 60 * 60 * 1000;

    return now >= matchStart && now <= endTime;
  };

  const filteredMatches = data
    .filter((post) =>
      [
        "hockey",
        "fih",
        "pro league",
        "indoor",
        "world cup",
        "olympics",
      ].some(
        (word) =>
          post.desc?.toLowerCase().includes(word) ||
          post.title?.toLowerCase().includes(word)
      )
    )

    // CHANGE: AM/PM filter now uses the local time from startTime.
    .filter((post) => {
      if (!timeFilter) return true;

      const localTime = getLocalMatchTime(post.startTime).toUpperCase();

      return localTime.includes(timeFilter);
    })

    // CHANGE: Sort by actual timestamp, not matchDate and time separately.
    .sort((a, b) => {
      const aLive = isLiveMatch(a.startTime);
      const bLive = isLiveMatch(b.startTime);

      if (aLive && !bLive) return -1;
      if (!aLive && bLive) return 1;

      const dateA = new Date(a.startTime).getTime();
      const dateB = new Date(b.startTime).getTime();

      return dateA - dateB;
    });

  // CHANGE: Group matches according to the viewer's local date.
  const groupByDate = (posts) => {
    return posts.reduce((groups, post) => {
      const dateKey = getLocalDateKey(post.startTime);

      if (!dateKey) return groups;

      if (!groups[dateKey]) groups[dateKey] = [];

      groups[dateKey].push(post);

      return groups;
    }, {});
  };

  const grouped = groupByDate(filteredMatches);

  if (err) return <p>Error loading matches.</p>;

  // CHANGE: YYYY-MM-DD keys sort chronologically.
  const sortedDates = Object.keys(grouped).sort();

  // CHANGE: Today's date also follows the viewer's local timezone.
  const today = getLocalDateKey(new Date());

  const finalDates = [
    today,
    ...sortedDates.filter((date) => date !== today),
  ];

  return (
    <section className="cricket-page">
      <div className="filter-bar">
        <button className="filter-btn active">Live</button>

        <select
          className="filter-select"
          value={timeFilter}
          onChange={(e) => setTimeFilter(e.target.value)}
        >
          <option value="">All Matches</option>
          <option value="AM">AM</option>
          <option value="PM">PM</option>
        </select>

        <button className="filter-btn">Popular</button>
      </div>

      {finalDates.map((date) => {
        if (!grouped[date]) return null;

        // CHANGE: Use local noon to prevent date shifting.
        const d = new Date(`${date}T12:00:00`);

        const dayName = d
          .toLocaleDateString("en-US", { weekday: "short" })
          .toUpperCase();

        const month = d
          .toLocaleDateString("en-US", { month: "short" })
          .toUpperCase();

        const dayNum = d.getDate();

        return (
          <div key={date}>
            <h3 className="date-heading">
              {dayName} <span>{month} {dayNum}</span>
            </h3>

            <div className="match-grid">
              {grouped[date].map((post) => (
                <div className="card-wrapper" key={post._id}>
                  <Link href={`/${post._id}`}>
                    <div className="match-card">
                      {/* CHANGE: LIVE badge uses startTime */}
                      {isLiveMatch(post.startTime) && (
                        <div className="live-badge">LIVE</div>
                      )}

                      <div className="match-date">
                        {month} {dayNum}
                      </div>

                      <div className="match-star">★</div>

                      <div className="match-flags image-bg">
                        <img src={post.file} alt={post.title} />
                      </div>

                      <h4 className="match-title">{post.title}</h4>

                      <div className="match-info-row">
                        <span className="left-time">
                          {getLocalMatchTime(post.startTime)}
                        </span>

                        <span className="right-league">{post.desc}</span>
                      </div>
                    </div>
                  </Link>

                  {session?.user?.role === "admin" && (
                    <button
                      className="delete-btn"
                      onClick={() => handleDelete(post._id)}
                    >
                      Delete
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}
