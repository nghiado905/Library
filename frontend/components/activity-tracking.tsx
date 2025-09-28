"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import type { ActivityLog } from "@/lib/api"
import { Activity, Search, Calendar, User, BookOpen } from "lucide-react"

interface ActivityTrackingProps {
  activities: ActivityLog[]
  isLoading: boolean
}

export function ActivityTracking({ activities, isLoading }: ActivityTrackingProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [filterType, setFilterType] = useState<"all" | "borrowed" | "returned">("all")

  const filteredActivities = useMemo(() => {
    let filtered = activities

    // Filter by type
    if (filterType !== "all") {
      filtered = filtered.filter((activity) =>
        filterType === "borrowed"
          ? activity.activity.toLowerCase().includes("borrowed")
          : activity.activity.toLowerCase().includes("returned"),
      )
    }

    // Filter by search query
    if (searchQuery.trim()) {
      filtered = filtered.filter((activity) => activity.activity.toLowerCase().includes(searchQuery.toLowerCase()))
    }

    // Sort by timestamp (newest first)
    return filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
  }, [activities, searchQuery, filterType])

  const stats = useMemo(() => {
    const borrowed = activities.filter((a) => a.activity.toLowerCase().includes("borrowed")).length
    const returned = activities.filter((a) => a.activity.toLowerCase().includes("returned")).length
    const uniqueUsers = new Set(activities.map((a) => a.user_id)).size

    return { borrowed, returned, uniqueUsers, total: activities.length }
  }, [activities])

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    return {
      date: date.toLocaleDateString(),
      time: date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    }
  }

  const getActivityType = (activity: string) => {
    if (activity.toLowerCase().includes("borrowed")) return "borrowed"
    if (activity.toLowerCase().includes("returned")) return "returned"
    return "other"
  }

  const getActivityIcon = (activity: string) => {
    const type = getActivityType(activity)
    switch (type) {
      case "borrowed":
        return <BookOpen className="h-4 w-4 text-orange-500" />
      case "returned":
        return <BookOpen className="h-4 w-4 text-green-500" />
      default:
        return <Activity className="h-4 w-4 text-muted-foreground" />
    }
  }

  const getActivityBadge = (activity: string) => {
    const type = getActivityType(activity)
    switch (type) {
      case "borrowed":
        return (
          <Badge variant="secondary" className="bg-orange-500/10 text-orange-500 border-orange-500/20">
            Borrowed
          </Badge>
        )
      case "returned":
        return (
          <Badge variant="secondary" className="bg-green-500/10 text-green-500 border-green-500/20">
            Returned
          </Badge>
        )
      default:
        return <Badge variant="outline">Activity</Badge>
    }
  }

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Activities</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? "..." : stats.total}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Books Borrowed</CardTitle>
            <BookOpen className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-500">{isLoading ? "..." : stats.borrowed}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Books Returned</CardTitle>
            <BookOpen className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-500">{isLoading ? "..." : stats.returned}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <User className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? "..." : stats.uniqueUsers}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Activity className="h-5 w-5" />
            <span>Activity Log</span>
          </CardTitle>
          <CardDescription>Track all borrowing and returning activities</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search activities..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex space-x-2">
              <Button
                variant={filterType === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterType("all")}
              >
                All
              </Button>
              <Button
                variant={filterType === "borrowed" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterType("borrowed")}
              >
                Borrowed
              </Button>
              <Button
                variant={filterType === "returned" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterType("returned")}
              >
                Returned
              </Button>
            </div>
          </div>

          {/* Activity List */}
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="flex items-center space-x-4 p-4 border border-border rounded-lg animate-pulse">
                  <div className="h-4 w-4 bg-muted rounded"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-muted rounded w-3/4"></div>
                    <div className="h-3 bg-muted rounded w-1/2"></div>
                  </div>
                  <div className="h-6 w-16 bg-muted rounded"></div>
                </div>
              ))}
            </div>
          ) : filteredActivities.length === 0 ? (
            <div className="text-center py-12">
              <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No activities found</h3>
              <p className="text-muted-foreground">
                {searchQuery || filterType !== "all" ? "Try adjusting your filters" : "No activities recorded yet"}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredActivities.map((activity) => {
                const { date, time } = formatTimestamp(activity.timestamp)
                return (
                  <div
                    key={activity._id}
                    className="flex items-center space-x-4 p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex-shrink-0">{getActivityIcon(activity.activity)}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{activity.activity}</p>
                      <div className="flex items-center space-x-4 mt-1">
                        <div className="flex items-center space-x-1 text-xs text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          <span>{date}</span>
                          <span>{time}</span>
                        </div>
                        <div className="flex items-center space-x-1 text-xs text-muted-foreground">
                          <User className="h-3 w-3" />
                          <span className="font-mono">{activity.user_id.slice(0, 8)}...</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex-shrink-0">{getActivityBadge(activity.activity)}</div>
                  </div>
                )
              })}
            </div>
          )}

          {filteredActivities.length > 0 && (
            <div className="mt-6 text-center">
              <p className="text-sm text-muted-foreground">
                Showing {filteredActivities.length} of {activities.length} activities
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
