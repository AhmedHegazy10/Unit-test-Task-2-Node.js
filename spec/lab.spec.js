
const request = require("supertest");
const app = require("..");
const { clearDatabase } = require("../db.connection");
const userModel = require("../models/user");
const todosModel = require("../models/todo");

describe("lab testing:", () => {
  let testAgent = request(app);
  let token;
  let userId;

  beforeEach(async () => {
    // Create a test user and get token
    let newUser = { name: "TestUser", email: "test@test.com", password: "1234567" };
    let res = await testAgent.post("/user/signup").send(newUser);
    userId = res.body.data._id;
    
    let loginRes = await testAgent.post("/user/login").send(newUser);
    token = loginRes.body.data;
  });

  afterEach(async () => {
    await clearDatabase();
  });

  describe("users routes:", () => {
    it("(GET /user/search) should respond with the correct user with the name requested", async () => { 
      let res = await testAgent.get("/user/search?name=TestUser");
      expect(res.status).toBe(200);
      expect(res.body.data.name).toEqual("TestUser");
    });

    it("GET /user/search with invalid name should respond with status 404 and the message", async () => {
      let res = await testAgent.get("/user/search?name=NonExistentUser");
      expect(res.status).toBe(404);
      expect(res.body.message).toContain("There is no user with name: NonExistentUser");
    });
  });


  describe("todos routes:", () => {
    it("(PATCH /todo) without title with id only should respond with res status 400 and a message", async () => {
      // First create a todo
      let todoRes = await testAgent.post("/todo")
        .set("Authorization", token)
        .send({ title: "Test Todo" });
      let todoId = todoRes.body.data._id;

      // Try to update without title
      let res = await testAgent.patch(`/todo/${todoId}`)
        .set("Authorization", token)
        .send({});
      
      expect(res.status).toBe(400);
      expect(res.body.message).toContain("title");
    });

    it("(PATCH /todo) with id and title should respond with status 200 and the new todo", async () => {
      // First create a todo
      let todoRes = await testAgent.post("/todo")
        .set("Authorization", token)
        .send({ title: "Original Title" });
      let todoId = todoRes.body.data._id;

      // Update with new title
      let res = await testAgent.patch(`/todo/${todoId}`)
        .set("Authorization", token)
        .send({ title: "Updated Title" });
      
      expect(res.status).toBe(200);
      expect(res.body.data.title).toEqual("Updated Title");
    });

    it("(GET /todo/user) should respond with the user's all todos", async () => {
      // Create some todos
      await testAgent.post("/todo")
        .set("Authorization", token)
        .send({ title: "Todo 1" });
      await testAgent.post("/todo")
        .set("Authorization", token)
        .send({ title: "Todo 2" });

      let res = await testAgent.get("/todo/user")
        .set("Authorization", token);
      
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveSize(2);
    });

    it("(GET /todo/user) for a user hasn't any todo, should respond with status 200 and a message", async () => {
      // Create a new user without todos
      let newUser2 = { name: "UserWithoutTodos", email: "test2@test.com", password: "1234567" };
      await testAgent.post("/user/signup").send(newUser2);
      let loginRes = await testAgent.post("/user/login").send(newUser2);
      let token2 = loginRes.body.data;

      let res = await testAgent.get("/todo/user")
        .set("Authorization", token2);
      
      expect(res.status).toBe(200);
      expect(res.body.message).toContain("Couldn't find any todos for this user");
    });
  });
});