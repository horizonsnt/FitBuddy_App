import { useState } from "react";
import { Layout } from "@/components/layout";
import { useApp } from "@/contexts/app-context";
import {
  useListFriends,
  useListFriendRequests,
  useSearchUsers,
  useSendFriendRequest,
  useRespondToFriendRequest,
  useRemoveFriend,
  getListFriendsQueryKey,
  getListFriendRequestsQueryKey,
  getSearchUsersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Users, UserPlus, UserCheck, Search, Check, X, Flame, UserX } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";

export default function Friends() {
  const { t } = useApp();
  const qc = useQueryClient();
  const [query, setQuery] = useState("");
  const [sentIds, setSentIds] = useState<Set<string>>(new Set());
  const debouncedQuery = useDebounce(query, 400);

  const { data: friends = [], isLoading: friendsLoading } = useListFriends();
  const { data: requests = [] } = useListFriendRequests();
  const searchEnabled = debouncedQuery.trim().length >= 2;
  const { data: searchResults = [], isFetching: searching } = useSearchUsers(
    { q: debouncedQuery },
    { query: { enabled: searchEnabled, queryKey: getSearchUsersQueryKey({ q: debouncedQuery }) } }
  );

  const sendRequest = useSendFriendRequest();
  const respond = useRespondToFriendRequest();
  const remove = useRemoveFriend();

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: getListFriendsQueryKey() });
    qc.invalidateQueries({ queryKey: getListFriendRequestsQueryKey() });
  };

  const handleSend = (userId: string) => {
    sendRequest.mutate({ data: { userId } }, {
      onSuccess: () => {
        setSentIds(prev => new Set(prev).add(userId));
      },
    });
  };

  const handleRespond = (id: number, action: "accept" | "reject") => {
    respond.mutate({ id, data: { action } }, { onSuccess: invalidate });
  };

  const handleRemove = (friendId: string) => {
    remove.mutate({ id: friendId }, { onSuccess: invalidate });
  };

  const caloriePercent = (consumed: number | null | undefined, goal: number | null | undefined) => {
    if (!consumed || !goal || goal === 0) return 0;
    return Math.min(100, Math.round((consumed / goal) * 100));
  };

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Users className="w-8 h-8 text-primary" />
            {t.friends.title}
          </h1>
          <p className="text-muted-foreground mt-1">{t.friends.subtitle}</p>
        </div>

        {/* Search */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <UserPlus className="w-5 h-5" />
              {t.friends.sendRequest}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder={t.friends.searchPlaceholder}
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
            </div>
            {debouncedQuery.trim().length >= 2 && (
              <div className="space-y-2">
                {searching && (
                  <p className="text-sm text-muted-foreground px-1">{t.friends.searching}</p>
                )}
                {!searching && searchResults.length === 0 && (
                  <p className="text-sm text-muted-foreground px-1">{t.friends.noResults}</p>
                )}
                {searchResults.map(user => (
                  <div key={user.id} className="flex items-center justify-between rounded-lg border border-border px-4 py-3 hover:bg-muted/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                        {user.displayName[0]?.toUpperCase() ?? "?"}
                      </div>
                      <span className="font-medium">{user.displayName}</span>
                    </div>
                    <Button
                      size="sm"
                      variant={sentIds.has(user.id) ? "secondary" : "default"}
                      disabled={sentIds.has(user.id) || sendRequest.isPending}
                      onClick={() => handleSend(user.id)}
                      className="gap-1.5"
                    >
                      {sentIds.has(user.id) ? (
                        <><UserCheck className="w-3.5 h-3.5" />{t.friends.alreadySent}</>
                      ) : (
                        <><UserPlus className="w-3.5 h-3.5" />{t.friends.sendRequest}</>
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pending requests */}
        {requests.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <UserCheck className="w-5 h-5" />
                {t.friends.pendingRequests}
                <span className="ml-1 bg-primary text-primary-foreground text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                  {requests.length}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              {requests.map(req => (
                <div key={req.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-600 font-bold text-sm">
                      {req.requester?.displayName?.[0]?.toUpperCase() ?? "?"}
                    </div>
                    <span className="font-medium">{req.requester?.displayName}</span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleRespond(req.id, "accept")}
                      className="gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {t.friends.accept}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleRespond(req.id, "reject")}
                      className="gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10"
                    >
                      <X className="w-3.5 h-3.5" />
                      {t.friends.reject}
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Friends list */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Users className="w-5 h-5" />
              {t.friends.title}
              {friends.length > 0 && (
                <span className="text-sm font-normal text-muted-foreground">({friends.length})</span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {friendsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />
                ))}
              </div>
            ) : friends.length === 0 ? (
              <div className="text-center py-10 space-y-2">
                <Users className="w-12 h-12 text-muted-foreground/30 mx-auto" />
                <p className="font-medium text-muted-foreground">{t.friends.noFriends}</p>
                <p className="text-sm text-muted-foreground">{t.friends.noFriendsDesc}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {friends.map(friend => {
                  const pct = caloriePercent(friend.todayCalories, friend.todayCaloriesGoal);
                  const hasData = friend.todayCalories != null && friend.todayCaloriesGoal != null;
                  return (
                    <div key={friend.id} className="flex items-center gap-4 rounded-xl border border-border p-4 hover:bg-muted/20 transition-colors">
                      {/* Avatar */}
                      <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold shrink-0">
                        {friend.profileImageUrl ? (
                          <img src={friend.profileImageUrl} alt={friend.displayName} className="w-11 h-11 rounded-full object-cover" />
                        ) : (
                          friend.displayName[0]?.toUpperCase() ?? "?"
                        )}
                      </div>

                      {/* Name + calorie bar */}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold truncate">{friend.displayName}</p>
                        {hasData ? (
                          <div className="mt-1.5 space-y-1">
                            <div className="flex items-center gap-1.5">
                              <Flame className="w-3 h-3 text-orange-500 shrink-0" />
                              <span className="text-xs text-muted-foreground">
                                {friend.todayCalories} / {friend.todayCaloriesGoal} {t.friends.calories} {t.friends.today}
                              </span>
                            </div>
                            <div className="h-1.5 bg-muted rounded-full overflow-hidden w-48 max-w-full">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: pct >= 100 ? "#ef4444" : pct >= 80 ? "#f97316" : "#10b981",
                                }}
                              />
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground mt-0.5">No data today</p>
                        )}
                      </div>

                      {/* Remove */}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                        onClick={() => handleRemove(friend.id)}
                      >
                        <UserX className="w-4 h-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
