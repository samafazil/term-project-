import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";
import {
  clearSessionCookie,
  createSession,
  getSessionToken,
  getUserFromCookieHeader,
  makeSessionCookie,
} from "../lib/session";

const app = express();
const PORT = 3001;

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());

// check current user
app.get("/api/auth/me", async (req, res) => {
  const user = await getUserFromCookieHeader(req.headers.cookie);
  res.json({ user });
});

// signup
app.post("/api/auth/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: "All fields are required." });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res.status(400).json({ error: "Email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
      },
    });

    const { token, expiresAt } = await createSession(user.id);

    res.setHeader("Set-Cookie", makeSessionCookie(token, expiresAt));
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Signup failed." });
  }
});

// signin
app.post("/api/auth/signin", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(400).json({ error: "Invalid credentials." });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);

    if (!valid) {
      return res.status(400).json({ error: "Invalid credentials." });
    }

    const { token, expiresAt } = await createSession(user.id);

    res.setHeader("Set-Cookie", makeSessionCookie(token, expiresAt));
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Signin failed." });
  }
});

// signout
app.post("/api/auth/signout", async (req, res) => {
  try {
    const token = await getSessionToken(req.headers.cookie);

    if (token) {
      await prisma.session.deleteMany({
        where: { token },
      });
    }

    res.setHeader("Set-Cookie", clearSessionCookie());
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Signout failed." });
  }
});

// get jokes
app.get("/api/jokes", async (_req, res) => {
  try {
    const jokes = await prisma.joke.findMany({
      include: {
        author: { select: { name: true } },
      },
      orderBy: [{ score: "desc" }, { createdAt: "asc" }],
    });

    res.json({
      jokes: jokes.map((j) => ({
        id: j.id,
        setup: j.setup,
        punchline: j.punchline,
        score: j.score,
        authorId: j.authorId,
        authorName: j.author.name,
        createdAt: j.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not load jokes." });
  }
});

// add joke
app.post("/api/jokes", async (req, res) => {
  try {
    const user = await getUserFromCookieHeader(req.headers.cookie);

    if (!user) {
      return res.status(401).json({ error: "Login required." });
    }

    const { setup, punchline } = req.body;

    if (!setup || !punchline) {
      return res.status(400).json({ error: "Setup and punchline are required." });
    }

    const joke = await prisma.joke.create({
      data: {
        setup,
        punchline,
        authorId: user.id,
      },
    });

    res.json({ joke });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not save joke." });
  }
});

// delete joke
app.delete("/api/jokes/:id", async (req, res) => {
  try {
    const user = await getUserFromCookieHeader(req.headers.cookie);

    if (!user) {
      return res.status(401).json({ error: "Login required." });
    }

    const jokeId = Number(req.params.id);

    const joke = await prisma.joke.findUnique({
      where: { id: jokeId },
    });

    if (!joke) {
      return res.status(404).json({ error: "Joke not found." });
    }

    if (joke.authorId !== user.id) {
      return res.status(403).json({ error: "You can only delete your own jokes." });
    }

    await prisma.joke.delete({
      where: { id: jokeId },
    });

    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not delete joke." });
  }
});

// vote
app.post("/api/jokes/:id/vote", async (req, res) => {
  try {
    const jokeId = Number(req.params.id);
    const { direction } = req.body;

    const joke = await prisma.joke.findUnique({
      where: { id: jokeId },
    });

    if (!joke) {
      return res.status(404).json({ error: "Not found." });
    }

    const newScore = direction === "up" ? joke.score + 1 : joke.score - 1;

    const updated = await prisma.joke.update({
      where: { id: jokeId },
      data: { score: newScore },
    });

    res.json({ joke: updated });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not update vote." });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});