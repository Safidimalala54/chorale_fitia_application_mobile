package com.fitia.choir.event.entity;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import com.fitia.choir.common.persistence.AbstractSyncEntity;
import com.fitia.choir.song.entity.SongEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;

@Entity
@Table(name = "choir_events")
public class ChoirEventEntity extends AbstractSyncEntity {

    @Column(nullable = false, length = 240)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(name = "event_type", nullable = false, length = 40)
    private ChoirEventType eventType;

    @Column(columnDefinition = "text")
    private String description;

    @Column(length = 300)
    private String location;

    @Column(length = 9)
    private String color;

    @Column(length = 80)
    private String icon;

    @Column(name = "start_date_time", nullable = false)
    private Instant startDateTime;

    @Column(name = "end_date_time", nullable = false)
    private Instant endDateTime;

    @Column(nullable = false)
    private boolean published;

    @ManyToMany
    @JoinTable(
            name = "choir_event_songs",
            joinColumns = @JoinColumn(name = "event_id"),
            inverseJoinColumns = @JoinColumn(name = "song_id"))
    @OrderColumn(name = "display_order")
    private List<SongEntity> songs = new ArrayList<>();

    protected ChoirEventEntity() {
    }

    public ChoirEventEntity(String title, ChoirEventType eventType, String description, String location,
            String color, String icon, Instant startDateTime, Instant endDateTime, boolean published) {
        update(title, eventType, description, location, color, icon, startDateTime, endDateTime, published);
    }

    public void update(String title, ChoirEventType eventType, String description, String location,
            String color, String icon, Instant startDateTime, Instant endDateTime, boolean published) {
        this.title = title;
        this.eventType = eventType;
        this.description = description;
        this.location = location;
        this.color = color;
        this.icon = icon;
        this.startDateTime = startDateTime;
        this.endDateTime = endDateTime;
        this.published = published;
    }

    public String getTitle() {
        return title;
    }

    public ChoirEventType getEventType() {
        return eventType;
    }

    public String getDescription() {
        return description;
    }

    public String getLocation() {
        return location;
    }

    public String getColor() {
        return color;
    }

    public String getIcon() {
        return icon;
    }

    public Instant getStartDateTime() {
        return startDateTime;
    }

    public Instant getEndDateTime() {
        return endDateTime;
    }

    public boolean isPublished() {
        return published;
    }

    public List<SongEntity> getSongs() {
        return List.copyOf(songs);
    }

    public void replaceSongs(List<SongEntity> songs) {
        this.songs.clear();
        this.songs.addAll(songs);
        touch();
    }
}
