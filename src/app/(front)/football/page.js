
"use client";

import "./football.css";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";

export default function Footballpage() {
  const { data: session } = useSession();

  const [data, setData] = useState([]);
  const [err, setErr] = useState(false);
  const [timeFilter, setTimeFilter] = useState("");

  const getData = async () => {
    try {
      const res = await fetch("/api/posts", {
        cache: "no-store",
      });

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
      await fetch(`/api/posts/${id}`, {
        method: "DELETE",
      });

      getData();
    } catch (err) {
      console.log(err);
    }
  };

  // CHANGE 1:
  // Match time browser ke local timezone mein show hoga.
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

  // CHANGE 2:
  // Match ki date bhi startTime se calculate hogi.
  // Is se timezone change hone par date bhi automatically change hogi.
  const getLocalDateKey = (startTime) => {
    if (!startTime) return "";

    const date = new Date(startTime);

    if (isNaN(date.getTime())) return "";

    const parts = new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);

    const get = (type) =>
      parts.find((part) => part.type === type)?.value;

    return `${get("year")}-${get("month")}-${get("day")}`;
  };

  // CHANGE 3:
  // LIVE status ab sirf actual startTime se calculate hoga.
  const isLiveMatch = (startTime) => {
    if (!startTime) return false;

    const matchStart = new Date(startTime).getTime();

    if (isNaN(matchStart)) return false;

    const now = Date.now();

    const endTime = matchStart + 4 * 60 * 60 * 1000;

    return now >= matchStart && now <= endTime;
  };

  // CHANGE 4:
  // AM/PM filter local match time ke mutabiq kaam karega.
  const filteredMatches = data
    .filter((post) =>
      ["football", "soccer", "fifa"].some(
        (word) =>
          post.desc?.toLowerCase().includes(word) ||
          post.title?.toLowerCase().includes(word)
      )
    )
    .filter((post) => {
      if (!timeFilter) return true;

      const localTime = getLocalMatchTime(
        post.startTime
      ).toUpperCase();

      return localTime.includes(timeFilter);
    })
    .sort((a, b) => {
      // CHANGE 5:
      // LIVE matches sab se pehle show honge.
      const aLive = isLiveMatch(a.startTime);
      const bLive = isLiveMatch(b.startTime);

      if (aLive && !bLive) return -1;
      if (!aLive && bLive) return 1;

      // Sorting actual timestamp se hogi.
      return (
        new Date(a.startTime).getTime() -
        new Date(b.startTime).getTime()
      );
    });

  // CHANGE 6:
  // Date grouping ab matchDate ki bajaye startTime se hogi.
  const groupByDate = (posts) => {
    return posts.reduce((groups, post) => {
      const dateKey = getLocalDateKey(post.startTime);

      if (!dateKey) return groups;

      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }

      groups[dateKey].push(post);

      return groups;
    }, {});
  };

  const grouped = groupByDate(filteredMatches);

  // CHANGE 7:
  // Dates YYYY-MM-DD format mein sort hongi.
  const sortedDates = Object.keys(grouped).sort();

  // CHANGE 8:
  // Aaj ki date bhi browser ke local timezone se calculate hogi.
  const today = getLocalDateKey(new Date());

  const finalDates = [
    today,
    ...sortedDates.filter((d) => d !== today),
  ];

  if (err) return <p>Error loading matches.</p>;

  return (
    <section className="cricket-page">

      <div className="filter-bar">

        <button className="filter-btn active">
          Live
        </button>

        <select
          className="filter-select"
          value={timeFilter}
          onChange={(e) => setTimeFilter(e.target.value)}
        >
          <option value="">All Matches</option>
          <option value="AM">AM</option>
          <option value="PM">PM</option>
        </select>

        <button className="filter-btn">
          Popular
        </button>

      </div>

      {finalDates.map((date) => {
        if (!grouped[date]) return null;

        // CHANGE 9:
        // Date ko local noon par parse kar rahe hain
        // taake date display karte waqt unwanted day shift na ho.
        const d = new Date(`${date}T12:00:00`);

        const dayName = d
          .toLocaleDateString("en-US", {
            weekday: "short",
          })
          .toUpperCase();

        const month = d
          .toLocaleDateString("en-US", {
            month: "short",
          })
          .toUpperCase();

        const dayNum = d.getDate();

        return (
          <div key={date}>

            <h3 className="date-heading">
              {dayName} <span>{month} {dayNum}</span>
            </h3>

            <div className="match-grid">

              {grouped[date].map((post) => (
                <div
                  className="card-wrapper"
                  key={post._id}
                >

                  <Link href={`/${post._id}`}>

                    <div className="match-card">

                      {/* CHANGE 10:
                          LIVE badge actual startTime se check hoga.
                      */}
                      {isLiveMatch(post.startTime) && (
                        <div className="live-badge">
                          LIVE
                        </div>
                      )}

                      <div className="match-date">
                        {month} {dayNum}
                      </div>

                      <div className="match-star">
                        ★
                      </div>

                      <div className="match-flags image-bg">
                        <img
                          src={post.file}
                          alt={post.title}
                        />
                      </div>

                      <h4 className="match-title">
                        {post.title}
                      </h4>

                      <div className="match-info-row">

                        <span className="left-time">
                          {getLocalMatchTime(post.startTime)}
                        </span>

                        <span className="right-league">
                          {post.desc}
                        </span>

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
