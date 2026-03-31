import { useEffect, useMemo, useState } from "react";
import "./App.css";

type SessionUser = {
  id: number;
  name: string;
  email: string;
} | null;

type JokeItem = {
  id: number;
  setup: string;
  punchline: string;
  score: number;
  authorId: number;
  authorName: string;
  createdAt: string;
};

type Page = "home" | "about" | "signin" | "signup" | "add-joke";

const API_BASE = "http://localhost:3001";

function Navbar({
  user,
  setCurrentPage,
  onSignOut,
}: {
  user: SessionUser;
  setCurrentPage: (page: Page) => void;
  onSignOut: () => void;
}) {
  return (
    <div className="navbar">
      <div className="nav-left">
        <button className="brand brand-button" onClick={() => setCurrentPage("home")}>
          DevJokes
        </button>

        <button className="nav-link nav-button" onClick={() => setCurrentPage("home")}>
          Home
        </button>

        <button className="nav-link nav-button" onClick={() => setCurrentPage("about")}>
          About
        </button>

        <button
          className={`nav-link nav-button ${!user ? "disabled" : ""}`}
          onClick={() => {
            if (user) setCurrentPage("add-joke");
          }}
        >
          Add Joke
        </button>
      </div>

      <div className="nav-right">
        {user ? (
          <>
            <span className="badge">{user.name}</span>
            <button className="secondary-button" onClick={onSignOut}>
              Sign out
            </button>
          </>
        ) : (
          <>
            <button className="secondary-button" onClick={() => setCurrentPage("signin")}>
              Sign in
            </button>
            <button className="primary-button" onClick={() => setCurrentPage("signup")}>
              Sign up
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function JokeCard({
  joke,
  onVote,
  onDelete,
  isTopJoke,
  canDelete,
}: {
  joke: JokeItem;
  onVote: (jokeId: number, direction: "up" | "down") => void;
  onDelete: (jokeId: number) => void;
  isTopJoke: boolean;
  canDelete: boolean;
}) {
  return (
    <article className="joke-card">
      <div className="vote-box">
        <button className="vote-button" onClick={() => onVote(joke.id, "up")}>
          ↑
        </button>
        <div className="vote-score">{joke.score}</div>
        <button className="vote-button" onClick={() => onVote(joke.id, "down")}>
          ↓
        </button>
      </div>

      <div>
        <h3 className="joke-setup">{joke.setup}</h3>
        <p className="joke-punchline">{joke.punchline}</p>

        <div className="joke-meta">
          {isTopJoke && <span className="badge">Top Joke</span>}
          <span className="badge">By {joke.authorName}</span>

          {canDelete && (
            <button className="delete-button" onClick={() => onDelete(joke.id)}>
              Delete
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function HomePage({
  jokes,
  loading,
  onVote,
  onDelete,
  user,
}: {
  jokes: JokeItem[];
  loading: boolean;
  onVote: (jokeId: number, direction: "up" | "down") => void;
  onDelete: (jokeId: number) => void;
  user: SessionUser;
}) {
  const topThree = jokes.slice(0, 3);
  const moreJokes = jokes.slice(3);

  return (
    <>
      <section className="hero">
        <h1>Welcome to DevJokes, where commits come with chuckles.</h1>
        <p>
          Browse programmer humor, vote the funniest ones to the top, and drop your own
          joke into the pile once you’re signed in.
        </p>
      </section>

      <section className="section-card">
        <h2 className="section-title">Joke Bin</h2>

        {loading ? (
          <p className="loading-text">Loading jokes...</p>
        ) : jokes.length === 0 ? (
          <p className="muted-text">No jokes found.</p>
        ) : (
          <>
            <div className="section-label">Top 3 Jokes</div>
            <div className="jokes-grid">
              {topThree.map((joke) => (
                <JokeCard
                  key={joke.id}
                  joke={joke}
                  onVote={onVote}
                  onDelete={onDelete}
                  isTopJoke
                  canDelete={!!user && user.id === joke.authorId}
                />
              ))}
            </div>

            {moreJokes.length > 0 && (
              <>
                <div className="section-label">More Jokes</div>
                <div className="jokes-grid">
                  {moreJokes.map((joke) => (
                    <JokeCard
                      key={joke.id}
                      joke={joke}
                      onVote={onVote}
                      onDelete={onDelete}
                      isTopJoke={false}
                      canDelete={!!user && user.id === joke.authorId}
                    />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </section>
    </>
  );
}

function AboutPage() {
  return (
    <section className="section-card">
      <h2 className="section-title">About DevJokes</h2>
      <p className="muted-text">
        DevJokes is a full-stack joke-sharing app for developers. Users can sign up,
        sign in, post jokes, and vote them up or down so the funniest ones rise into
        the Top 3.
      </p>
    </section>
  );
}

function AuthForm({
  mode,
  onSuccess,
}: {
  mode: "signin" | "signup";
  onSuccess: (user: SessionUser) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const isSignUp = mode === "signup";

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    try {
      const response = await fetch(
        `${API_BASE}/api/auth/${isSignUp ? "signup" : "signin"}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(
            isSignUp ? { name, email, password } : { email, password }
          ),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Something went wrong.");
        return;
      }

      onSuccess(data.user ?? null);
    } catch (error) {
      console.error(error);
      setError("Could not connect to the server.");
    }
  };

  return (
    <section className="form-card center-card">
      <h2 className="form-title">{isSignUp ? "Create your account" : "Sign in"}</h2>
      <p className="form-copy">
        {isSignUp
          ? "Make an account so you can add jokes to the collection."
          : "Sign in to add your own jokes and join the voting chaos."}
      </p>

      <form onSubmit={handleSubmit}>
        {isSignUp && (
          <div className="field">
            <label htmlFor="name">Name</label>
            <input
              id="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your name"
            />
          </div>
        )}

        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
          />
        </div>

        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
          />
        </div>

        {error && <div className="error-text">{error}</div>}

        <div className="button-row">
          <button className="primary-button" type="submit">
            {isSignUp ? "Create account" : "Sign in"}
          </button>
        </div>
      </form>
    </section>
  );
}

function AddJokePage({
  user,
  onSaved,
}: {
  user: SessionUser;
  onSaved: () => void;
}) {
  const [setup, setSetup] = useState("");
  const [punchline, setPunchline] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  if (!user) {
    return (
      <section className="form-card center-card">
        <h2 className="form-title">Sign in to add a joke</h2>
        <p className="form-copy">Joke submission is available to signed-in users only.</p>
      </section>
    );
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API_BASE}/api/jokes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ setup, punchline }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Could not save joke.");
        return;
      }

      setSuccess("Joke saved.");
      setSetup("");
      setPunchline("");
      onSaved();
    } catch (error) {
      console.error(error);
      setError("Could not connect to the server.");
    }
  };

  return (
    <section className="form-card center-card">
      <h2 className="form-title">Add a New Joke</h2>
      <p className="form-copy">
        Drop in a setup and punchline. Once it saves, it will appear back on the homepage.
      </p>

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="setup">Setup</label>
          <input
            id="setup"
            value={setup}
            onChange={(event) => setSetup(event.target.value)}
            placeholder="What is a web developer's favorite tea?"
          />
        </div>

        <div className="field">
          <label htmlFor="punchline">Punchline</label>
          <textarea
            id="punchline"
            value={punchline}
            onChange={(event) => setPunchline(event.target.value)}
            placeholder="URL Grey."
          />
        </div>

        {error && <div className="error-text">{error}</div>}
        {success && <div className="success-text">{success}</div>}

        <div className="button-row">
          <button className="primary-button" type="submit">
            Save Joke
          </button>
        </div>
      </form>
    </section>
  );
}

function App() {
  const [user, setUser] = useState<SessionUser>(null);
  const [jokes, setJokes] = useState<JokeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState<Page>("home");

  const sortedJokes = useMemo(() => {
    return [...jokes].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
  }, [jokes]);

  const loadCurrentUser = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/auth/me`, {
        credentials: "include",
      });
      const data = await response.json();
      setUser(data.user ?? null);
    } catch {
      setUser(null);
    }
  };

  const loadJokes = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/jokes`, {
        credentials: "include",
      });
      const data = await response.json();
      setJokes(data.jokes ?? []);
    } catch (error) {
      console.error(error);
      setJokes([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCurrentUser();
    loadJokes();
  }, []);

  const handleSignOut = async () => {
    await fetch(`${API_BASE}/api/auth/signout`, {
      method: "POST",
      credentials: "include",
    });

    setUser(null);
    setCurrentPage("home");
  };

  const handleVote = async (jokeId: number, direction: "up" | "down") => {
    try {
      const response = await fetch(`${API_BASE}/api/jokes/${jokeId}/vote`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ direction }),
      });

      if (!response.ok) return;

      await loadJokes();
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async (jokeId: number) => {
    try {
      const response = await fetch(`${API_BASE}/api/jokes/${jokeId}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) return;

      await loadJokes();
    } catch (error) {
      console.error(error);
    }
  };

  const handleAuthSuccess = async (nextUser: SessionUser) => {
    setUser(nextUser);
    await loadJokes();
    setCurrentPage("home");
  };

  const handleJokeSaved = async () => {
    await loadJokes();
    setCurrentPage("home");
  };

  return (
    <div className="page-shell">
      <Navbar
        user={user}
        setCurrentPage={setCurrentPage}
        onSignOut={handleSignOut}
      />

      {currentPage === "home" && (
        <HomePage
          jokes={sortedJokes}
          loading={loading}
          onVote={handleVote}
          onDelete={handleDelete}
          user={user}
        />
      )}

      {currentPage === "about" && <AboutPage />}

      {currentPage === "signin" && (
        <AuthForm mode="signin" onSuccess={handleAuthSuccess} />
      )}

      {currentPage === "signup" && (
        <AuthForm mode="signup" onSuccess={handleAuthSuccess} />
      )}

      {currentPage === "add-joke" && (
        <AddJokePage user={user} onSaved={handleJokeSaved} />
      )}
    </div>
  );
}

export default App;