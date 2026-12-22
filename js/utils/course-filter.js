
export function filterCourses(courses, { query = '', category = '', format = '' }) {
  const searchTerm = query.trim().toLocaleLowerCase('sv');

  return courses.filter((course) => {
    const text = `${course.title} ${course.number || ''} ${course.description}`;

    return (
      text.toLocaleLowerCase('sv').includes(searchTerm) &&
      (!category || course.category === category) &&
      (!format || course.formats?.includes(format))
    );
  });
}
