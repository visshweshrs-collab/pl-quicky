import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Crown, Heart } from "lucide-react";
import { API_BASE_URL } from "../../config/api";
import { teams } from "../../data/teams";


/*
|--------------------------------------------------------------------------
| FORM INDICATOR
|--------------------------------------------------------------------------
*/

const FormIndicator = ({ form = [] }) => {
  if (!Array.isArray(form) || form.length === 0) {
    return (
      <span className="block text-center text-xs text-pl-muted">
        —
      </span>
    );
  }

  const recent = form.slice(-5);

  return (
    <div className="flex items-center justify-center gap-1">
      {recent.map((result, index) => {
        const value =
          typeof result === "string"
            ? result.toUpperCase()
            : result?.result?.toUpperCase?.() || "";
        const isLatest = index === recent.length - 1;

        let className =
          "w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-black transition-transform duration-200 hover:scale-125";

        if (value === "W") {
          className += " bg-pl-pink/15 text-pl-pink";
        } else if (value === "D") {
          className += " bg-pl-violet/20 text-pl-violetLight";
        } else if (value === "L") {
          className += " bg-pl-magenta/15 text-pl-magenta";
        } else {
          className += " bg-pl-navy text-pl-lavender";
        }

        // Most recent match gets a ring so the latest result stands out
        if (isLatest) {
          className += " ring-1 ring-white/50";
        }

        return (
          <span
            key={index}
            className={className}
            title={isLatest ? `Latest: ${value}` : value}
          >
            {value || "—"}
          </span>
        );
      })}
    </div>
  );
};


/*
|--------------------------------------------------------------------------
| SORT STANDINGS
|--------------------------------------------------------------------------
*/

const sortStandings = (rows) => {
  return [...rows]
    .sort((a, b) => {
      const pointsDiff =
        Number(b.points || 0) -
        Number(a.points || 0);

      if (pointsDiff !== 0) {
        return pointsDiff;
      }

      const goalDifferenceDiff =
        Number(b.goalDifference || 0) -
        Number(a.goalDifference || 0);

      if (goalDifferenceDiff !== 0) {
        return goalDifferenceDiff;
      }

      const goalsForDiff =
        Number(b.goalsFor || 0) -
        Number(a.goalsFor || 0);

      if (goalsForDiff !== 0) {
        return goalsForDiff;
      }

      const winsDiff =
        Number(b.won || 0) -
        Number(a.won || 0);

      if (winsDiff !== 0) {
        return winsDiff;
      }

      return (
        Number(a.originalPosition || 999) -
        Number(b.originalPosition || 999)
      );
    })
    .map((team, index) => ({
      ...team,
      position: index + 1,
    }));
};


/*
|--------------------------------------------------------------------------
| MAIN COMPONENT
|--------------------------------------------------------------------------
*/

const StandingsTable = ({
  limit = null,
  compact = false,
  showLegend = true,
  allowTabs = true,
}) => {
  const [standings, setStandings] = useState([]);
  const [activeTab, setActiveTab] = useState("overall");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);


  /*
  |--------------------------------------------------------------------------
  | FETCH STANDINGS
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    let cancelled = false;

    const fetchStandings = async () => {
      try {
        setLoading(true);
        setError(null);

        const url =
          `${API_BASE_URL}/api/standings?type=${activeTab}`;

        console.log("Fetching standings from:", url);

        const response = await fetch(url);

        if (!response.ok) {
          throw new Error(
            `Failed to fetch standings (${response.status})`
          );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid standings response from server"
          );
        }

        const formatted = data.map((team) => ({
          position: Number(team.position || 0),

          originalPosition: Number(
            team.originalPosition ||
            team.position ||
            999
          ),

          teamId: team.teamId,

          teamName:
            team.teamName || "",

          shortName:
            team.shortName || "",

          logo:
            team.logo || "",

          played: Number(
            team.played || 0
          ),

          won: Number(
            team.won || 0
          ),

          drawn: Number(
            team.drawn || 0
          ),

          lost: Number(
            team.lost || 0
          ),

          goalsFor: Number(
            team.goalsFor || 0
          ),

          goalsAgainst: Number(
            team.goalsAgainst || 0
          ),

          goalDifference: Number(
            team.goalDifference || 0
          ),

          points: Number(
            team.points || 0
          ),

          form: Array.isArray(team.form)
            ? team.form
            : [],
        }));

        if (!cancelled) {
          setStandings(
            sortStandings(formatted)
          );
        }

      } catch (err) {
        console.error(
          "Error fetching standings:",
          err
        );

        if (!cancelled) {
          setError(
            err.message ||
            "Unable to load standings"
          );
        }

      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchStandings();

    return () => {
      cancelled = true;
    };
  }, [activeTab]);


  /*
  |--------------------------------------------------------------------------
  | POSITION COLOUR
  |--------------------------------------------------------------------------
  */

  // Zone thresholds match the legend: 1-4 Champions League, 5-7 Europe, 18-20 relegation
  const getZone = (position) => {
    if (position <= 4) {
      return {
        label: "Champions League",
        bar: "bg-pl-pink shadow-[0_0_10px_rgba(0,168,232,0.8)]",
        badge: "bg-pl-pink/15 text-pl-pink ring-1 ring-pl-pink/40",
      };
    }
    if (position >= 5 && position <= 7) {
      return {
        label: "European Competition",
        bar: "bg-pl-violet",
        badge: "bg-pl-violet/20 text-pl-violetLight ring-1 ring-pl-violet/40",
      };
    }
    if (position >= 18) {
      return {
        label: "Relegation",
        bar: "bg-pl-magenta shadow-[0_0_10px_rgba(230,28,120,0.8)]",
        badge: "bg-pl-magenta/15 text-pl-magenta ring-1 ring-pl-magenta/40",
      };
    }
    return { label: "", bar: "bg-transparent", badge: "bg-pl-navy text-slate-300" };
  };

  // The visitor's favourite club (same storage key and default as App.jsx)
  const favouriteApiId = (() => {
    try {
      const favouriteId =
        localStorage.getItem("pl_quicky_favourite_team") ||
        localStorage.getItem("pl_pulse_favourite_team") ||
        "arsenal";
      return teams.find((t) => t.id === favouriteId)?.apiId ?? null;
    } catch {
      return null;
    }
  })();

  // Leader's points drive the "points vs leader" bars
  const leaderPoints = standings.reduce(
    (max, team) => Math.max(max, Number(team.points || 0)),
    0
  );


  /*
  |--------------------------------------------------------------------------
  | DISPLAY DATA
  |--------------------------------------------------------------------------
  */

  const displayData = limit
    ? standings.slice(0, limit)
    : standings;


  /*
  |--------------------------------------------------------------------------
  | LOADING
  |--------------------------------------------------------------------------
  */

  if (loading) {
    return (
      <div className="w-full">
        <div className="bg-pl-card rounded-2xl shadow-sm border border-pl-border overflow-hidden">

          <div className="p-6">

            <div className="animate-pulse space-y-4">

              {[1, 2, 3, 4, 5].map(
                (item) => (
                  <div
                    key={item}
                    className="h-12 bg-pl-navy rounded-lg"
                  />
                )
              )}

            </div>

          </div>

        </div>
      </div>
    );
  }


  /*
  |--------------------------------------------------------------------------
  | ERROR
  |--------------------------------------------------------------------------
  */

  if (error) {
    return (
      <div className="w-full">

        <div className="bg-pl-card rounded-2xl shadow-sm border border-pl-magenta/30 p-6">

          <div className="text-center">

            <p className="text-pl-magenta font-medium">
              Unable to load standings
            </p>

            <p className="text-sm text-pl-lavender mt-1 break-words">
              {error}
            </p>

            <p className="text-xs text-pl-muted mt-3">
              API: {API_BASE_URL}
            </p>

          </div>

        </div>

      </div>
    );
  }


  /*
  |--------------------------------------------------------------------------
  | TABLE
  |--------------------------------------------------------------------------
  */

  return (
    <div className="w-full">

      <div className="bg-pl-card rounded-2xl shadow-sm border border-pl-border overflow-hidden">


        {/* HEADER */}

        <div
          className={`${
            compact ? "p-4" : "p-6"
          } border-b border-pl-border`}
        >

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">

            <div>

              <h2
                className={`font-bold text-pl-text ${
                  compact
                    ? "text-lg"
                    : "text-xl"
                }`}
              >
                Premier League Standings
              </h2>

              {!compact && (
                <p className="text-sm text-pl-lavender mt-1">
                  2026/27 Season
                </p>
              )}

            </div>


            {/* TABS */}

            {allowTabs && (
              <div className="flex items-center gap-1 bg-pl-navy p-1 rounded-lg">

                <button
                  type="button"
                  onClick={() =>
                    setActiveTab("overall")
                  }
                  className={`px-4 py-2 text-sm font-medium rounded-md transition ${
                    activeTab === "overall"
                      ? "bg-pl-navy text-pl-pink shadow-sm"
                      : "text-pl-lavender hover:text-pl-text"
                  }`}
                >
                  Overall
                </button>


                <button
                  type="button"
                  onClick={() =>
                    setActiveTab("home")
                  }
                  className={`px-4 py-2 text-sm font-medium rounded-md transition ${
                    activeTab === "home"
                      ? "bg-pl-navy text-pl-pink shadow-sm"
                      : "text-pl-lavender hover:text-pl-text"
                  }`}
                >
                  Home
                </button>


                <button
                  type="button"
                  onClick={() =>
                    setActiveTab("away")
                  }
                  className={`px-4 py-2 text-sm font-medium rounded-md transition ${
                    activeTab === "away"
                      ? "bg-pl-navy text-pl-pink shadow-sm"
                      : "text-pl-lavender hover:text-pl-text"
                  }`}
                >
                  Away
                </button>

              </div>
            )}

          </div>

        </div>


        {/* TABLE TYPE */}

        <div className="px-6 py-3 bg-pl-dark/40 border-b border-pl-border">

          <p className="text-xs font-semibold text-pl-lavender uppercase tracking-wide">

            {activeTab === "overall"
              ? "Overall Standings"
              : activeTab === "home"
              ? "Home Standings"
              : "Away Standings"}

          </p>

        </div>


        {/* TABLE */}

        <div className="overflow-x-auto">

          <table className="w-full min-w-[760px]">

            <thead>

              <tr className="bg-pl-dark/40 border-b border-pl-border">

                <th className="px-4 py-3 text-left text-[11px] font-bold text-pl-lavender uppercase tracking-wider w-16">
                  #
                </th>

                {/* Club column stays pinned while the table scrolls sideways on phones */}
                <th className="sticky left-0 z-[1] bg-[#100927] px-4 py-3 text-left text-[11px] font-bold text-pl-lavender uppercase tracking-wider md:static md:bg-transparent">
                  Team
                </th>

                {["P", "W", "D", "L", "GF", "GA", "GD"].map((label) => (
                  <th
                    key={label}
                    className="px-3 py-3 text-center text-[11px] font-bold text-pl-lavender uppercase tracking-wider"
                  >
                    {label}
                  </th>
                ))}

                <th className="px-3 py-3 text-center text-[11px] font-black text-pl-pink uppercase tracking-wider">
                  Pts
                </th>

                <th className="px-4 py-3 text-center text-[11px] font-bold text-pl-lavender uppercase tracking-wider">
                  Form
                </th>

              </tr>

            </thead>


            {/* key={activeTab}: rows replay their entrance when switching Overall / Home / Away */}
            <tbody
              key={activeTab}
              className="pl-stagger-rows divide-y divide-pl-border"
            >

              {displayData.map((row, index) => {
                const zone = getZone(row.position);
                const isLeader = row.position === 1;
                const isFavourite =
                  favouriteApiId !== null &&
                  Number(row.teamId) === Number(favouriteApiId);
                const gap = Math.max(0, leaderPoints - Number(row.points || 0));
                const pointsShare =
                  leaderPoints > 0
                    ? Math.max(4, Math.round((Number(row.points || 0) / leaderPoints) * 100))
                    : 0;
                const nextRowExists = index < displayData.length - 1;
                const cutLine =
                  nextRowExists && row.position === 4
                    ? "[&>td]:border-b-2 [&>td]:border-dashed [&>td]:border-pl-pink/40"
                    : nextRowExists && row.position === 17
                      ? "[&>td]:border-b-2 [&>td]:border-dashed [&>td]:border-pl-magenta/40"
                      : "";

                return (
                  <tr
                    key={
                      row.teamId ||
                      row.teamName
                    }
                    style={{ "--row": index }}
                    className={`group transition-colors hover:bg-pl-navy/60 ${cutLine}`}
                  >

                    {/* POSITION: zone bar on the row edge + tinted badge */}

                    <td className="relative px-4 py-3.5">

                      <span
                        aria-hidden="true"
                        className={`absolute inset-y-2 left-0 w-1 rounded-r-full transition-all duration-300 group-hover:inset-y-1 ${zone.bar}`}
                      />

                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg font-display text-xs font-black transition-transform duration-300 group-hover:scale-110 ${
                          isLeader
                            ? "bg-brand-gradient text-white shadow-glow-pink"
                            : zone.badge
                        }`}
                        title={zone.label || undefined}
                      >
                        {row.position}
                      </span>

                    </td>


                    {/* TEAM: crest, name, markers and points-vs-leader bar */}

                    <td className="sticky left-0 z-[1] bg-pl-card px-4 py-3.5 max-md:shadow-[8px_0_10px_-8px_rgba(0,0,0,0.7)] group-hover:bg-[#1A0F3A] md:static md:bg-transparent md:group-hover:bg-transparent">

                      <Link
                        to={`/teams/${row.teamId}`}
                        className="group/team flex items-center gap-3"
                      >

                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pl-navy/70 p-1.5 ring-1 transition-all duration-300 group-hover:ring-pl-pink/50 ${
                            isFavourite ? "ring-pl-magenta/60" : "ring-pl-border"
                          }`}
                        >

                          {row.logo ? (

                            <img
                              src={row.logo}
                              alt={row.teamName}
                              className="pl-crest-pop pl-crest-glow h-full w-full object-contain transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110"
                              onError={(e) => {
                                e.currentTarget.style.display =
                                  "none";
                              }}
                            />

                          ) : (

                            <span className="text-xs font-bold text-pl-lavender">
                              {row.teamName
                                ?.charAt(0)
                                ?.toUpperCase()}
                            </span>

                          )}

                        </div>


                        <div className="min-w-0">

                          <p
                            className="flex items-center gap-1.5 font-bold text-pl-text transition-colors group-hover/team:text-pl-pink"
                            title={row.shortName && row.shortName !== row.teamName ? row.shortName : undefined}
                          >
                            <span className="truncate">{row.teamName}</span>

                            {isLeader && (
                              <Crown className="h-3.5 w-3.5 shrink-0 text-pl-pink" aria-label="League leader" />
                            )}

                            {isFavourite && (
                              <Heart className="h-3.5 w-3.5 shrink-0 fill-pl-magenta text-pl-magenta" aria-label="Your club" />
                            )}
                          </p>

                          {/* Points as a share of the leader's total */}
                          <div className="mt-1.5 flex items-center gap-2">
                            <div className="h-1 w-20 overflow-hidden rounded-full bg-pl-navy sm:w-28">
                              <div
                                className="pl-grow h-full rounded-full bg-brand-gradient-x"
                                style={{ width: `${pointsShare}%` }}
                              />
                            </div>
                            <span className="whitespace-nowrap text-[10px] font-semibold text-pl-muted">
                              {gap === 0 ? "Leader" : `−${gap} pts`}
                            </span>
                          </div>

                        </div>

                      </Link>

                    </td>


                    {/* PLAYED / WON / DRAWN / LOST */}

                    <td className="px-3 py-3.5 text-center text-sm text-slate-200">
                      {row.played}
                    </td>

                    <td className="px-3 py-3.5 text-center text-sm font-semibold text-slate-100">
                      {row.won}
                    </td>

                    <td className="px-3 py-3.5 text-center text-sm text-pl-lavender">
                      {row.drawn}
                    </td>

                    <td className="px-3 py-3.5 text-center text-sm text-pl-lavender">
                      {row.lost}
                    </td>


                    {/* GF / GA */}

                    <td className="px-3 py-3.5 text-center text-sm text-slate-300">
                      {row.goalsFor}
                    </td>

                    <td className="px-3 py-3.5 text-center text-sm text-slate-300">
                      {row.goalsAgainst}
                    </td>


                    {/* GD pill */}

                    <td className="px-3 py-3.5 text-center">

                      <span
                        className={`inline-block min-w-[2.5rem] rounded-md px-2 py-0.5 text-xs font-bold ${
                          row.goalDifference > 0
                            ? "bg-pl-pink/10 text-pl-pink"
                            : row.goalDifference < 0
                              ? "bg-pl-magenta/10 text-pl-magenta"
                              : "bg-pl-navy text-slate-300"
                        }`}
                      >
                        {row.goalDifference > 0
                          ? `+${row.goalDifference}`
                          : row.goalDifference}
                      </span>

                    </td>


                    {/* POINTS */}

                    <td className="px-3 py-3.5 text-center">

                      <span
                        className={`font-display text-lg font-black ${
                          isLeader
                            ? "bg-brand-gradient-x bg-clip-text text-transparent"
                            : "text-white"
                        }`}
                      >
                        {row.points}
                      </span>

                    </td>


                    {/* FORM */}

                    <td className="px-4 py-3.5">

                      <FormIndicator
                        form={row.form}
                      />

                    </td>

                  </tr>
                );
              })}

            </tbody>

          </table>

        </div>


        {/* EMPTY */}

        {displayData.length === 0 && (

          <div className="p-10 text-center">

            <p className="text-pl-lavender">
              No standings data available.
            </p>

          </div>

        )}


        {/* LEGEND */}

        {showLegend && (

          <div className="px-6 py-4 border-t border-pl-border bg-pl-dark/40">

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-pl-lavender">

              <div className="flex items-center gap-2">
                <span className="h-3 w-1 rounded-full bg-pl-pink shadow-[0_0_8px_rgba(0,168,232,0.7)]" />
                <span>
                  Champions League
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="h-3 w-1 rounded-full bg-pl-violet" />
                <span>
                  European Competition
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="h-3 w-1 rounded-full bg-pl-magenta shadow-[0_0_8px_rgba(230,28,120,0.7)]" />
                <span>
                  Relegation
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Crown className="h-3.5 w-3.5 text-pl-pink" />
                <span>
                  Leader
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Heart className="h-3.5 w-3.5 fill-pl-magenta text-pl-magenta" />
                <span>
                  Your club
                </span>
              </div>

              <div className="ml-auto">
                <span>
                  P = Played · W = Won · D = Drawn · L = Lost · Bar = points vs leader
                </span>
              </div>

            </div>

          </div>

        )}


        {/* VIEW FULL TABLE */}

        {limit &&
          standings.length > limit && (

            <div className="px-6 py-4 border-t border-pl-border">

              <Link
                to="/standings"
                className="inline-flex items-center gap-2 text-sm font-semibold text-pl-pink hover:text-pl-pinkLight"
              >
                View Full Standings
                <ChevronRight className="w-4 h-4" />
              </Link>

            </div>

          )}

      </div>

    </div>
  );
};

export default StandingsTable;