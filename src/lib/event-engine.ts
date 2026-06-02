import {
  NAKSHATRAS,
  PLANET_NAMES_ZH,
  RETROGRADE_PLANETS,
  SIGN_NAMES_ZH,
} from "./constants";
import {
  ALL_BODIES,
  configureEphemeris,
  findEclipsesInRange,
  findMoonPhasesInRange,
  getLongitude,
  getSpeed,
  type BodyKey,
} from "./ephemeris";
import type { AstroEvent, CalendarParams } from "./types";
import {
  binarySearchCrossing,
  formatDateTime,
  formatDegree,
  formatEventTitle,
  getNakshatraIndex,
  getNakshatraName,
  getSignIndex,
  getSignName,
  parseTimezoneOffset,
  slugify,
  yearJulianRangeInTimezone,
} from "./utils";

const BODY_STEP: Record<BodyKey, number> = {
  moon: 0.25,
  sun: 1,
  mercury: 0.5,
  venus: 0.5,
  mars: 0.5,
  jupiter: 2,
  saturn: 2,
  north_node: 3,
  south_node: 3,
};

const MIN_ADVANCE: Record<BodyKey, number> = {
  moon: 1 / 24,
  sun: 1 / 24,
  mercury: 1 / 24,
  venus: 1 / 24,
  mars: 1 / 24,
  jupiter: 1 / 12,
  saturn: 1 / 12,
  north_node: 1 / 6,
  south_node: 1 / 6,
};

function syncState(jd: number, body: BodyKey) {
  const lon = getLongitude(jd, body);
  return { lon, sign: getSignIndex(lon), nak: getNakshatraIndex(lon) };
}

function makeEvent(
  base: Omit<AstroEvent, "metadata" | "timezone">,
  params: CalendarParams
): AstroEvent {
  return {
    ...base,
    timezone: params.timezone,
    metadata: {
      ayanamsa: params.ayanamsa,
      nodeType: params.nodeType,
    },
  };
}

function detectBodyEvents(
  params: CalendarParams,
  tzOffset: number,
  startJd: number,
  endJd: number,
  body: BodyKey
): AstroEvent[] {
  const events: AstroEvent[] = [];
  const planetZh = PLANET_NAMES_ZH[body];

  let jd = startJd;
  let state = syncState(jd, body);

  while (jd < endJd) {
    const nextJd = Math.min(jd + BODY_STEP[body], endJd);
    const nextLon = getLongitude(nextJd, body);
    const nextSign = getSignIndex(nextLon);
    const nextNak = getNakshatraIndex(nextLon);

    if (nextSign !== state.sign) {
      const crossJd = binarySearchCrossing(
        jd,
        nextJd,
        (mid) => getSignIndex(getLongitude(mid, body)) !== state.sign
      );
      const signName = SIGN_NAMES_ZH[nextSign];
      const dt = formatDateTime(crossJd, tzOffset);
      events.push(
        makeEvent(
          {
            id: slugify(["sign_change", body, crossJd.toFixed(4)]),
            category: "sign_change",
            title: formatEventTitle(dt.datetime, dt.weekday, `${planetZh}进入${signName}`),
            datetime: dt.datetime,
            weekday: dt.weekday,
            year: dt.year,
            month: dt.month,
            day: dt.day,
            planet: planetZh,
            sign: signName,
          },
          params
        )
      );
      if (nextNak !== state.nak) {
        const nak = NAKSHATRAS[nextNak];
        const nakLabel = `${nak.en}（${nak.zh}）`;
        events.push(
          makeEvent(
            {
              id: slugify(["nakshatra_change", body, crossJd.toFixed(4)]),
              category: "nakshatra_change",
              title: formatEventTitle(dt.datetime, dt.weekday, `${planetZh}进入 ${nakLabel}`),
              datetime: dt.datetime,
              weekday: dt.weekday,
              year: dt.year,
              month: dt.month,
              day: dt.day,
              planet: planetZh,
              nakshatra: nakLabel,
            },
            params
          )
        );
      }
      jd = crossJd + MIN_ADVANCE[body];
      state = syncState(jd, body);
      continue;
    }

    if (nextNak !== state.nak) {
      const crossJd = binarySearchCrossing(
        jd,
        nextJd,
        (mid) => getNakshatraIndex(getLongitude(mid, body)) !== state.nak
      );
      const nak = NAKSHATRAS[nextNak];
      const nakLabel = `${nak.en}（${nak.zh}）`;
      const dt = formatDateTime(crossJd, tzOffset);
      events.push(
        makeEvent(
          {
            id: slugify(["nakshatra_change", body, crossJd.toFixed(4)]),
            category: "nakshatra_change",
            title: formatEventTitle(dt.datetime, dt.weekday, `${planetZh}进入 ${nakLabel}`),
            datetime: dt.datetime,
            weekday: dt.weekday,
            year: dt.year,
            month: dt.month,
            day: dt.day,
            planet: planetZh,
            nakshatra: nakLabel,
          },
          params
        )
      );
      jd = crossJd + MIN_ADVANCE[body];
      state = syncState(jd, body);
      continue;
    }

    jd = nextJd;
    state = { lon: nextLon, sign: nextSign, nak: nextNak };
  }

  return events;
}

function detectRetrogradeEvents(
  params: CalendarParams,
  tzOffset: number,
  startJd: number,
  endJd: number
): AstroEvent[] {
  const events: AstroEvent[] = [];

  for (const body of RETROGRADE_PLANETS) {
    let jd = startJd;
    let wasRetro = getSpeed(jd, body) < 0;

    while (jd < endJd) {
      const nextJd = Math.min(jd + 1, endJd);
      const isRetro = getSpeed(nextJd, body) < 0;

      if (isRetro !== wasRetro) {
        const crossJd = binarySearchCrossing(
          jd,
          nextJd,
          (mid) => (getSpeed(mid, body) < 0) !== wasRetro
        );
        const lon = getLongitude(crossJd, body);
        const signName = getSignName(lon);
        const degreeFormatted = formatDegree(lon);
        const dt = formatDateTime(crossJd, tzOffset);
        const planetZh = PLANET_NAMES_ZH[body];
        const category = isRetro ? "retrograde_start" : "retrograde_end";
        const action = isRetro ? "开始逆行" : "结束逆行";

        events.push(
          makeEvent(
            {
              id: slugify([category, body, crossJd.toFixed(4)]),
              category,
              title: formatEventTitle(
                dt.datetime,
                dt.weekday,
                `${planetZh}在${signName}${degreeFormatted}${action}`
              ),
              datetime: dt.datetime,
              weekday: dt.weekday,
              year: dt.year,
              month: dt.month,
              day: dt.day,
              planet: planetZh,
              sign: signName,
              degree: lon % 30,
              degreeFormatted: degreeFormatted,
            },
            params
          )
        );
        wasRetro = isRetro;
        jd = crossJd + 0.1;
      } else {
        jd = nextJd;
      }
    }
  }

  return events;
}

function detectConjunctions(
  params: CalendarParams,
  tzOffset: number,
  startJd: number,
  endJd: number
): AstroEvent[] {
  const events: AstroEvent[] = [];
  const bodies = ALL_BODIES.filter(
    (b) => b !== "south_node" && b !== "moon"
  );

  for (const body of bodies) {
    const step = BODY_STEP[body];
    let jd = startJd;
    let prevSign = getSignIndex(getLongitude(jd, body));

    while (jd < endJd) {
      const nextJd = Math.min(jd + step, endJd);
      const nextSign = getSignIndex(getLongitude(nextJd, body));

      if (nextSign !== prevSign) {
        const crossJd = binarySearchCrossing(
          jd,
          nextJd,
          (mid) => getSignIndex(getLongitude(mid, body)) !== prevSign
        );
        const newSignIdx = getSignIndex(getLongitude(crossJd, body));
        const signName = SIGN_NAMES_ZH[newSignIdx];
        const dt = formatDateTime(crossJd, tzOffset);
        const planetZh = PLANET_NAMES_ZH[body];

        for (const other of bodies) {
          if (other === body) continue;
          if (getSignIndex(getLongitude(crossJd, other)) === newSignIdx) {
            const otherZh = PLANET_NAMES_ZH[other];
            events.push(
              makeEvent(
                {
                  id: slugify(["conjunction", body, other, crossJd.toFixed(4)]),
                  category: "conjunction",
                  title: formatEventTitle(dt.datetime, dt.weekday, `${planetZh} × ${otherZh} ${signName}`),
                  datetime: dt.datetime,
                  weekday: dt.weekday,
                  year: dt.year,
                  month: dt.month,
                  day: dt.day,
                  planets: [planetZh, otherZh],
                  sign: signName,
                },
                params
              )
            );
          }
        }
        prevSign = newSignIdx;
        jd = crossJd + step / 8;
      } else {
        jd = nextJd;
        prevSign = nextSign;
      }
    }
  }

  return events;
}

function detectEclipseEvents(
  params: CalendarParams,
  tzOffset: number,
  startJd: number,
  endJd: number
): AstroEvent[] {
  const events: AstroEvent[] = [];
  const { solar, lunar } = findEclipsesInRange(startJd, endJd);

  for (const { jd } of solar) {
    const lon = getLongitude(jd, "sun");
    const dt = formatDateTime(jd, tzOffset);
    events.push(
      makeEvent(
        {
          id: slugify(["solar_eclipse", jd.toFixed(4)]),
          category: "solar_eclipse",
          title: formatEventTitle(dt.datetime, dt.weekday, `日食 ${getSignName(lon)} ${formatDegree(lon)} ${getNakshatraName(lon)}`),
          datetime: dt.datetime,
          weekday: dt.weekday,
          year: dt.year,
          month: dt.month,
          day: dt.day,
          sign: getSignName(lon),
          degree: lon % 30,
          degreeFormatted: formatDegree(lon),
          nakshatra: getNakshatraName(lon),
        },
        params
      )
    );
  }

  for (const { jd } of lunar) {
    const lon = getLongitude(jd, "moon");
    const dt = formatDateTime(jd, tzOffset);
    events.push(
      makeEvent(
        {
          id: slugify(["lunar_eclipse", jd.toFixed(4)]),
          category: "lunar_eclipse",
          title: formatEventTitle(dt.datetime, dt.weekday, `月食 ${getSignName(lon)} ${formatDegree(lon)} ${getNakshatraName(lon)}`),
          datetime: dt.datetime,
          weekday: dt.weekday,
          year: dt.year,
          month: dt.month,
          day: dt.day,
          sign: getSignName(lon),
          degree: lon % 30,
          degreeFormatted: formatDegree(lon),
          nakshatra: getNakshatraName(lon),
        },
        params
      )
    );
  }

  return events;
}

function detectMoonPhaseEvents(
  params: CalendarParams,
  tzOffset: number,
  startJd: number,
  endJd: number
): AstroEvent[] {
  const events: AstroEvent[] = [];
  const { newMoons, fullMoons } = findMoonPhasesInRange(startJd, endJd);

  for (const jd of newMoons) {
    const lon = getLongitude(jd, "moon");
    const dt = formatDateTime(jd, tzOffset);
    events.push(
      makeEvent(
        {
          id: slugify(["new_moon", jd.toFixed(4)]),
          category: "new_moon",
          title: formatEventTitle(dt.datetime, dt.weekday, `新月 ${getSignName(lon)} ${formatDegree(lon)} ${getNakshatraName(lon)}`),
          datetime: dt.datetime,
          weekday: dt.weekday,
          year: dt.year,
          month: dt.month,
          day: dt.day,
          sign: getSignName(lon),
          degree: lon % 30,
          degreeFormatted: formatDegree(lon),
          nakshatra: getNakshatraName(lon),
        },
        params
      )
    );
  }

  for (const jd of fullMoons) {
    const lon = getLongitude(jd, "moon");
    const dt = formatDateTime(jd, tzOffset);
    events.push(
      makeEvent(
        {
          id: slugify(["full_moon", jd.toFixed(4)]),
          category: "full_moon",
          title: formatEventTitle(dt.datetime, dt.weekday, `满月 ${getSignName(lon)} ${formatDegree(lon)} ${getNakshatraName(lon)}`),
          datetime: dt.datetime,
          weekday: dt.weekday,
          year: dt.year,
          month: dt.month,
          day: dt.day,
          sign: getSignName(lon),
          degree: lon % 30,
          degreeFormatted: formatDegree(lon),
          nakshatra: getNakshatraName(lon),
        },
        params
      )
    );
  }

  return events;
}

export function generateCalendarEvents(params: CalendarParams): AstroEvent[] {
  configureEphemeris(params.ayanamsa, params.nodeType);
  const tzOffset = parseTimezoneOffset(params.timezone);
  const { startJd, endJd } = yearJulianRangeInTimezone(params.year, tzOffset);

  const events: AstroEvent[] = [];

  for (const body of ALL_BODIES) {
    events.push(...detectBodyEvents(params, tzOffset, startJd, endJd, body));
  }

  events.push(...detectRetrogradeEvents(params, tzOffset, startJd, endJd));
  events.push(...detectConjunctions(params, tzOffset, startJd, endJd));
  events.push(...detectEclipseEvents(params, tzOffset, startJd, endJd));
  events.push(...detectMoonPhaseEvents(params, tzOffset, startJd, endJd));

  events.sort((a, b) => a.datetime.localeCompare(b.datetime));
  return events.filter((e) => e.year === params.year);
}
