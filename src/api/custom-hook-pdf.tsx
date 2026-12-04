import axios, { endpoints } from '@/utils/axios';

const URL_Attendance = endpoints.attendance.attendance;
const URL_Calender = endpoints.Calendar.calendar;

type UseGetAllAttendanceParams = {
  from?: string;
  to?: string;
  employeeId?: string;
};

export async function AttendancePdf(params?: UseGetAllAttendanceParams) {
  /* BUILD ATTENDANCE QUERY */
  const attendanceParams = new URLSearchParams();

  if (params?.from) attendanceParams.append('from', params.from);
  if (params?.to) attendanceParams.append('to', params.to);
  if (params?.employeeId) attendanceParams.append('user_id', params.employeeId);

  const attendanceUrl = attendanceParams.toString()
    ? `${URL_Attendance}?${attendanceParams}`
    : URL_Attendance;

  /* BUILD CALENDAR QUERY */
  const calendarParams = new URLSearchParams({
    sort: 'date',
    order: 'asc',
  });

  if (params?.from) calendarParams.append('from', params.from);
  if (params?.to) calendarParams.append('to', params.to);

  const calendarUrl = `${URL_Calender}?${calendarParams.toString()}`;

  try {
    const [attendanceRes, calendarRes] = await Promise.all([
      axios.get(attendanceUrl),
      axios.get(calendarUrl),
    ]);

    return {
      attendance: attendanceRes?.data?.data ?? [],
      calendarDays: calendarRes?.data?.data ?? [],
    };
  } catch (error) {
    console.error('Failed fetch PDF data:', error);
    throw error;
  }
}
