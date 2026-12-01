import EnrollmentsDao from "./dao";
export default function EnrollmentRoutes(app, db) {
  const dao = EnrollmentsDao(db);
  const enrollUserInCourse = async (req, res) => {
    let { uid, cid } = req.params;
    if (uid === "current") {
      if (!req.session["currentUser"]) {
        return res.status(401).send("Unauthorized");
      }
      uid = req.session["currentUser"]._id;
    }
    const status = await dao.enrollUserInCourse(uid, cid);
    res.send(status);
  };
  const unenrollUserFromCourse = async (req, res) => {
    let { uid, cid } = req.params;
    if (uid === "current") {
      if (!req.session["currentUser"]) {
        return res.status(401).send("Unauthorized");
      }
      uid = req.session["currentUser"]._id;
    }
    const status = await dao.unenrollUserFromCourse(uid, cid);
    res.send(status);
  };
  app.post("/api/users/:uid/courses/:cid", enrollUserInCourse);
  app.delete("/api/users/:uid/courses/:cid", unenrollUserFromCourse);
}
